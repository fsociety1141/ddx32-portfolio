const requestForm = document.querySelector('#request');
const contactEmail = document.querySelector('#contact-email');
const addressButton = document.querySelector('#copy-address');
const addressStatus = document.querySelector('#address-status');
const requestStatus = document.querySelector('#request-status');
const requestText = document.querySelector('#request-text');
const requestDraft = document.querySelector('#request-draft');
const serviceOptions = Array.from(requestForm.querySelectorAll('input[name="service"]'));

requestForm.hidden = false;
addressButton.hidden = !navigator.clipboard;

for (const link of document.querySelectorAll('[data-request-service]')) {
  link.addEventListener('click', () => {
    const option = serviceOptions.find(input => input.value === link.dataset.requestService);
    if (option) {
      option.checked = true;
      clearRequestFeedback();
    }
  });
}

requestForm.addEventListener('input', clearRequestFeedback);

requestForm.addEventListener('submit', event => {
  event.preventDefault();
  const subject = encodeURIComponent('Заявка на разработку сайта');
  const body = encodeURIComponent(buildRequest());
  const draft = document.createElement('a');
  draft.href = `${contactEmail.getAttribute('href')}?subject=${subject}&body=${body}`;
  draft.click();
  requestStatus.textContent = 'Черновик готов. Если окно не открылось, скопируйте заявку.';
});

addressButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(contactEmail.textContent.trim());
    addressStatus.textContent = 'Адрес скопирован.';
  } catch {
    addressStatus.textContent = 'Выделите адрес и скопируйте его вручную.';
  }
});

document.querySelector('#copy-request').addEventListener('click', async () => {
  if (!requestForm.reportValidity()) return;
  const body = buildRequest();
  try {
    await navigator.clipboard.writeText(body);
    requestStatus.textContent = 'Заявка скопирована. Вставьте её в чат Telegram или в письмо.';
  } catch {
    requestDraft.value = body;
    requestText.hidden = false;
    requestDraft.focus();
    requestDraft.select();
    requestStatus.textContent = 'Текст выделен. Скопируйте его вручную.';
  }
});

function buildRequest() {
  const values = new FormData(requestForm);
  const services = values.getAll('service');
  const lines = [
    'Заявка на сайт',
    `Имя — ${values.get('name').trim()}`,
    `Контакт — ${values.get('contact').trim()}`,
  ];
  if (services.length) lines.push(`Услуги — ${services.join(', ')}`);

  const description = values.get('message').trim();
  if (description) lines.push('', description);

  return lines.join('\n').replace(/\r?\n/g, '\r\n');
}

function clearRequestFeedback() {
  requestStatus.textContent = '';
  requestText.hidden = true;
}
