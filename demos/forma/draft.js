const form = document.querySelector('#options');
const result = document.querySelector('#result');
const draft = document.querySelector('#draft');
const day = document.querySelector('#date');
const now = new Date();
day.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

form.addEventListener('submit', event => {
  event.preventDefault();
  const options = new FormData(form);
  const car = options.get('car').trim();
  const date = day.value.split('-').reverse().join('.');
  draft.value = [
    'Здравствуйте! Хочу записаться на детейлинг.',
    'Услуга — ' + options.get('service'),
    car && 'Автомобиль — ' + car,
    date && 'Желаемая дата — ' + date,
    'Подскажите, какое время свободно?'
  ].filter(Boolean).join('\n');
  form.hidden = true;
  result.hidden = false;
  draft.focus();
});

document.querySelector('#back').addEventListener('click', () => {
  result.hidden = true;
  form.hidden = false;
  form.querySelector(':checked').focus();
});
