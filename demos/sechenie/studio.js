const projects = document.querySelectorAll('.index button');
const images = document.querySelectorAll('.photographs img');

for (const project of projects) {
  project.addEventListener('click', () => {
    projects.forEach((button, index) => {
      const selected = button === project;
      button.setAttribute('aria-pressed', String(selected));
      document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
      images[index].hidden = !selected;
    });
  });
}
