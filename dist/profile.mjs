const emailLink = document.querySelector("#profile-email");
const copyButton = document.querySelector("#profile-copy");
const copyStatus = document.querySelector("#profile-copy-status");

if (emailLink && copyButton && copyStatus) {
  const email = emailLink.getAttribute("href").slice("mailto:".length).split("?")[0];
  copyButton.hidden = false;
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email);
      copyStatus.textContent = "Address copied.";
    } catch {
      copyStatus.textContent = email;
    }
  });
}

const printButton = document.querySelector("#resume-print");
if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener("click", () => window.print());
}
