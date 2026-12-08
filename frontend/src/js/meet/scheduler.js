import { call } from '../api/api.js';
import { confirmBox } from '../ui/dialog.js';
import { modal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';

import { ICON } from '../utils/constants.js';

import {
  $,
  $$,
  esc,
  node,
  need,
} from '../utils/helpers.js';

import {
  fmt,
  iso,
  parseWIB,
  timeOf,
  todayWIB,
} from '../utils/formatter.js';

import { S } from '../utils/storage.js';

import {
  PLACES,
  mapUrl,
} from './places.js';

function tomorrowWIB() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Jakarta',
  }).format(
    new Date(Date.now() + 86400000)
  );
}

function formatPlanDate(dateString) {
  return fmt(parseWIB(dateString), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function getPlaceLink(plan) {
  const savedPlace = PLACES.find(
    (place) => place.key === plan.place_key
  );

  return savedPlace
    ? mapUrl(savedPlace)
    : mapUrl({
        name: plan.place_name,
      });
}

function buildPlanCard(plan) {
  const goingNames = Array.isArray(plan.going_names)
    ? plan.going_names
    : [];

  const date = parseWIB(plan.starts_at);

  const canEdit =
    Number(plan.creator_id) === Number(S.me.id);

  const placeLink = getPlaceLink(plan);

  return `
    <li>
      <article class="pitem">

        <time
          class="dateblock"
          datetime="${esc(iso(plan.starts_at))}"
        >
          <small>
            ${esc(fmt(date, { month: 'short' }))}
          </small>

          <b>
            ${esc(fmt(date, { day: 'numeric' }))}
          </b>
        </time>

        <div class="pi">

          <h3>${esc(plan.title)}</h3>

          <p class="muted">
            ${esc(formatPlanDate(plan.starts_at))},
            ${esc(timeOf(plan.starts_at))} WIB
            ·
            <a
              href="${esc(placeLink)}"
              target="_blank"
              rel="noopener noreferrer"
            >
              ${esc(plan.place_name)}
            </a>
          </p>

          <p class="muted">
            ${Number(plan.going || 0)} ikut
            ${
              Number(plan.no || 0)
                ? `, ${Number(plan.no)} tidak bisa`
                : ''
            }
          </p>

          ${
            plan.note
              ? `<p class="muted">${esc(plan.note)}</p>`
              : ''
          }

          <div class="acts">

            <button
              type="button"
              class="btn sm rsvp ${plan.mine === 'going' ? 'on' : 'paper'}"
              data-plan-action="rsvp"
              data-plan-id="${Number(plan.id)}"
              data-status="going"
            >
              Ikut
            </button>

            <button
              type="button"
              class="btn sm rsvp no ${plan.mine === 'no' ? 'on' : 'paper'}"
              data-plan-action="rsvp"
              data-plan-id="${Number(plan.id)}"
              data-status="no"
            >
              Ga bisa
            </button>

            ${
              canEdit
                ? `
                  <button
                    type="button"
                    class="btn sm paper"
                    data-plan-action="edit"
                    data-plan-id="${Number(plan.id)}"
                  >
                    Ubah
                  </button>

                  <button
                    type="button"
                    class="btn sm danger"
                    data-plan-action="delete"
                    data-plan-id="${Number(plan.id)}"
                  >
                    Hapus
                  </button>
                `
                : ''
            }

          </div>

          ${
            goingNames.length
              ? `
                <p class="who-go">
                  Ikut: ${esc(goingNames.join(', '))}
                  ${
                    Number(plan.going || 0) > goingNames.length
                      ? ' dan lainnya'
                      : ''
                  }
                </p>
              `
              : ''
          }

        </div>
      </article>
    </li>
  `;
}

function planForm(existingPlan = null) {
  const isEditing = Boolean(existingPlan);

  const knownPlace = existingPlan
    ? PLACES.some(
        (place) => place.key === existingPlan.place_key
      )
    : true;

  const selectedPlace = existingPlan
    ? knownPlace
      ? existingPlan.place_key
      : 'other'
    : 'kampus-pl';

  const dateValue = existingPlan
    ? existingPlan.starts_at.slice(0, 10)
    : tomorrowWIB();

  const timeValue = existingPlan
    ? existingPlan.starts_at.slice(11, 16)
    : '15:00';

  const placeOptions = PLACES.map((place) => `
    <option
      value="${esc(place.key)}"
      ${selectedPlace === place.key ? 'selected' : ''}
    >
      ${esc(place.name)}
    </option>
  `).join('');

  const body = node(`
    <div class="plan-form">

      <label class="field">
        <span>Mau ngapain?</span>

        <input
          class="in"
          id="pTitle"
          maxlength="60"
          placeholder="Misalnya: Makan siang bareng"
          value="${isEditing ? esc(existingPlan.title) : ''}"
        >
      </label>

      <label class="field">
        <span>Tempat</span>

        <select class="in" id="pPlace">
          ${placeOptions}

          <option
            value="other"
            ${selectedPlace === 'other' ? 'selected' : ''}
          >
            Tempat lain...
          </option>
        </select>
      </label>

      <label
        class="field"
        id="pOtherW"
        ${selectedPlace === 'other' ? '' : 'hidden'}
      >
        <span>Nama tempat</span>

        <input
          class="in"
          id="pOther"
          maxlength="60"
          placeholder="Masukkan nama tempat"
          value="${
            selectedPlace === 'other' && existingPlan
              ? esc(existingPlan.place_name)
              : ''
          }"
        >
      </label>

      <div class="row">

        <label class="field">
          <span>Tanggal</span>

          <input
            class="in"
            id="pDate"
            type="date"
            min="${todayWIB()}"
            value="${esc(dateValue)}"
          >
        </label>

        <label class="field">
          <span>Jam (WIB)</span>

          <input
            class="in"
            id="pTime"
            type="time"
            value="${esc(timeValue)}"
          >
        </label>

      </div>

      <label class="field">
        <span>Catatan (opsional)</span>

        <input
          class="in"
          id="pNote"
          maxlength="120"
          placeholder="Misalnya: kumpul di lobi jam 14.45"
          value="${
            existingPlan
              ? esc(existingPlan.note || '')
              : ''
          }"
        >
      </label>

    </div>
  `);

  const placeSelect = $('#pPlace', body);
  const otherWrapper = $('#pOtherW', body);

  placeSelect.addEventListener('change', () => {
    otherWrapper.hidden = placeSelect.value !== 'other';
  });

  return body;
}

function readPlanForm(body) {
  const titleInput = $('#pTitle', body);
  const placeSelect = $('#pPlace', body);
  const otherInput = $('#pOther', body);
  const dateInput = $('#pDate', body);
  const timeInput = $('#pTime', body);
  const noteInput = $('#pNote', body);

  const placeKey = placeSelect.value;

  const selectedPlace = PLACES.find(
    (place) => place.key === placeKey
  );

  const placeName = placeKey === 'other'
    ? otherInput.value.trim()
    : selectedPlace
      ? selectedPlace.name
      : '';

  const date = dateInput.value;
  const time = timeInput.value;

  need(
    titleInput.value.trim().length >= 2,
    'Judul rencana minimal 2 huruf.',
    titleInput
  );

  need(
    placeName.length >= 2,
    'Isi nama tempatnya.',
    placeKey === 'other' ? otherInput : placeSelect
  );

  need(
    Boolean(date && time),
    'Isi tanggal dan jamnya.',
    dateInput
  );

  const selectedDate = new Date(
    `${date}T${time}:00+07:00`
  );

  need(
    !Number.isNaN(selectedDate.getTime()) &&
      selectedDate.getTime() > Date.now() - 300000,
    'Waktunya sudah lewat. Pilih waktu yang akan datang.',
    dateInput
  );

  return {
    title: titleInput.value.trim(),

    place_key:
      placeKey === 'other'
        ? ''
        : placeKey,

    place_name: placeName,

    starts_at: `${date} ${time}:00`,

    note: noteInput.value.trim(),
  };
}

async function refreshChatData(convId, handlers = {}) {
  if (typeof handlers.loadOverview === 'function') {
    await handlers.loadOverview(true);
  }

  if (typeof handlers.refreshMessages === 'function') {
    await handlers.refreshMessages(convId);
  }
}

async function updateRsvp(planId, status, refresh) {
  try {
    const plan = S.plans[planId];

    const nextStatus =
      plan && plan.mine === status
        ? 'none'
        : status;

    const updated = await call('plan_rsvp', {
      plan_id: planId,
      status: nextStatus,
    });

    S.plans[planId] = Object.assign(
      S.plans[planId] || {},
      updated
    );

    refresh();

  } catch (error) {
    toast(error.message, true);
  }
}

async function editPlan(plan, handlers, refresh) {
  const body = planForm(plan);

  modal({
    title: 'Ubah rencana',
    body,
    actions: [
      {
        label: 'Batal',
        cls: 'paper',
        run: () => {},
      },

      {
        label: 'Simpan',
        cls: 'coral',

        run: async () => {
          const data = readPlanForm(body);

          const updated = await call('plan_update', {
            plan_id: Number(plan.id),
            ...data,
          });

          S.plans[plan.id] = updated;

          toast('Rencana diperbarui.');

          await refreshChatData(
            Number(plan.conv_id),
            handlers
          );

          refresh();
        },
      },
    ],
  });
}

async function deletePlan(plan, handlers, refresh) {
  const confirmed = await confirmBox(
    'Rencana ini akan dihapus dari jadwal dan chat. Lanjut?',
    'Hapus rencana'
  );

  if (!confirmed) return;

  try {
    await call('plan_delete', {
      plan_id: Number(plan.id),
    });

    delete S.plans[plan.id];

    toast('Rencana dihapus.');

    await refreshChatData(
      Number(plan.conv_id),
      handlers
    );

    refresh();

  } catch (error) {
    toast(error.message, true);
  }
}

function paintPlanList(box, plans, handlers, refresh) {
  if (!plans.length) {
    box.innerHTML = `
      <div class="empty card">
        <h2>Belum ada rencana</h2>
        <p>
          Buat rencana di tab sebelah,
          nanti muncul di sini dan di chat.
        </p>
      </div>
    `;

    return;
  }

  box.innerHTML = `
    <ul>
      ${plans.map(buildPlanCard).join('')}
    </ul>
  `;

  box.onclick = async (event) => {
    const target =
      event.target instanceof Element
        ? event.target
        : null;

    if (!target) return;

    const button = target.closest('[data-plan-action]');
    if (!button) return;

    const action = button.dataset.planAction;
    const planId = Number(button.dataset.planId);

    const plan = S.plans[planId];

    if (!plan) return;

    if (action === 'rsvp') {
      const status = button.dataset.status;

      if (
        status === 'going' ||
        status === 'no'
      ) {
        await updateRsvp(
          planId,
          status,
          refresh
        );

        await refreshChatData(
          Number(plan.conv_id),
          handlers
        );
      }

    } else if (action === 'edit') {
      editPlan(plan, handlers, refresh);

    } else if (action === 'delete') {
      await deletePlan(
        plan,
        handlers,
        refresh
      );
    }
  };
}

export async function openSchedule(
  conversationId,
  handlers = {}
) {
  const convId = Number(conversationId);

  const conversation = (S.convs || []).find(
    (item) => Number(item.id) === convId
  );

  if (
    !Number.isSafeInteger(convId) ||
    convId <= 0 ||
    !conversation
  ) {
    toast('Percakapan tidak ditemukan.', true);
    return;
  }

  const body = node(`
    <div class="sched">

      <div
        class="tabs sched-tabs"
        role="tablist"
        aria-label="Menu jadwal"
      >
        <button
          type="button"
          role="tab"
          data-sched-tab="new"
          aria-selected="true"
        >
          Buat rencana
        </button>

        <button
          type="button"
          role="tab"
          data-sched-tab="list"
          aria-selected="false"
        >
          Rencana mendatang
        </button>
      </div>

      <div class="sched-body"></div>

    </div>
  `);

  const box = $('.sched-body', body);

  let currentTab = 'new';
  let currentPlans = [];

  function refreshList() {
    const plans = currentPlans
      .map((id) => S.plans[id])
      .filter(Boolean);

    paintPlanList(
      box,
      plans,
      handlers,
      refreshList
    );
  }

  async function showList() {
    currentTab = 'list';

    box.innerHTML = `
      <p class="muted">
        Memuat rencana mendatang...
      </p>
    `;

    try {
      const result = await call('plan_list');

      const plans = Array.isArray(result.plans)
        ? result.plans
        : [];

      plans.forEach((plan) => {
        S.plans[plan.id] = plan;
      });

      currentPlans = plans
        .filter(
          (plan) => Number(plan.conv_id) === convId
        )
        .map((plan) => Number(plan.id));

      refreshList();

    } catch (error) {
      box.innerHTML = '';

      toast(error.message, true);
    }
  }

  function showNew() {
    currentTab = 'new';

    const form = planForm();

    const submit = node(`
      <button
        type="button"
        class="btn coral block"
      >
        ${ICON.send}
        Kirim rencana
      </button>
    `);

    submit.addEventListener('click', async () => {
      if (submit.disabled) return;

      submit.disabled = true;

      try {
        const data = readPlanForm(form);

        const created = await call('plan_create', {
          conv_id: convId,
          ...data,
        });

        S.plans[created.id] = created;

        toast('Rencana terkirim ke chat.');

        await refreshChatData(
          convId,
          handlers
        );

        await showList();

        show('list');

      } catch (error) {
        toast(error.message, true);

      } finally {
        submit.disabled = false;
      }
    });

    box.replaceChildren(
      form,
      submit
    );
  }

  function show(tab) {
    currentTab = tab;

    $$('.sched-tabs [data-sched-tab]', body)
      .forEach((button) => {
        button.setAttribute(
          'aria-selected',
          String(button.dataset.schedTab === tab)
        );
      });

    if (tab === 'new') {
      showNew();
    } else {
      showList();
    }
  }

  $$('.sched-tabs [data-sched-tab]', body)
    .forEach((button) => {
      button.addEventListener('click', () => {
        show(button.dataset.schedTab);
      });
    });

  S.sched = {
    repaint() {
      if (!box.isConnected || currentTab !== 'list') {
        return;
      }

      refreshList();
    },
  };

  const modalInstance = modal({
    title: `Jadwal · ${conversation.name}`,
    body,
    wide: true,
  });

  if (modalInstance && modalInstance.el) {
    modalInstance.el.addEventListener('close', () => {
      if (S.sched) {
        S.sched = null;
      }
    });
  }

  show('new');
}