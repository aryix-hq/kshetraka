document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("print-note-btn");
  if (btn) {
    btn.addEventListener("click", () => {
      window.print();
    });
  }
});
