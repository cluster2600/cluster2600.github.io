const dateButtons = document.querySelectorAll('.dates button')
function showChapter(id) {
  for (const button of dateButtons) {
    const panel = document.getElementById(button.getAttribute('aria-controls'))
    panel.hidden = panel.id !== id
    button.setAttribute('aria-pressed', String(!panel.hidden))
  }
}
for (const button of dateButtons) button.onclick = () => showChapter(button.getAttribute('aria-controls'))
for (const next of document.querySelectorAll('[data-go]')) next.onclick = () => {
  showChapter(next.dataset.go)
  document.querySelector('.dates [aria-pressed=true]').focus({preventScroll:true})
  document.getElementById('decisions').scrollIntoView()
}
