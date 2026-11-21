const notes = [
  {
    stack:"PRODUCT DESIGN / MENUDOT", project:"menudot",
    title:"Keep the table with the order.",
    description:"A QR scan starts at a table, but its context has to survive menu browsing, checkout, and order tracking. The staff view should show the same order state the diner sees.",
    flow:"Scan table QR → Browse menu → Place order → Track status",
    check:"Open two table links in separate browser sessions. Confirm that each order stays with the right table.",
  },
  {
    stack:"DESKTOP ARCHITECTURE / OMNIDOT", project:"omnidot",
    title:"Put approval at the action boundary.",
    description:"The desktop UI collects the request, the sidecar coordinates tools, and the integration checks the recipient and shows an approval step before taking action.",
    flow:"React UI → JSON-RPC sidecar → Tool validation → User approval",
    check:"Cancel at the approval screen and confirm that the action never runs. Try a mismatched recipient and verify that the workflow stops for correction.",
  },
  {
    stack:"DEVELOPER TOOLS / C-PULSE", project:"c-pulse",
    title:"Make pointer state visible.",
    description:"The extension is designed to show how variables and pointers change while a C program runs. A useful visualizer should let a learner compare the diagram with the source line that changed it.",
    flow:"C source → Instrumented execution → Captured state → VS Code view",
    check:"Walk through a pointer reassignment and compare the diagram with the assignment in the source.",
  },
];
const buttons = [...document.querySelectorAll("[data-note]")];
const card = document.querySelector("#notebook-card");
const caseLink = document.querySelector("#notebook-case");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const pause = document.querySelector("#pause");
const still = () => motion.matches || pause.getAttribute("aria-pressed")==="true";

buttons.forEach((button, index) => button.addEventListener("click", () => {
  const note = notes[index];
  buttons.forEach((choice, position) => choice.setAttribute("aria-pressed",String(position===index)));
  document.querySelector("#notebook-stack").textContent = note.stack;
  document.querySelector("#notebook-heading").textContent = note.title;
  document.querySelector("#notebook-description").textContent = note.description;
  document.querySelector("#notebook-code").textContent = note.flow;
  document.querySelector("#notebook-check").textContent = note.check;
  caseLink.href = "?project=" + note.project + "#work";
  caseLink.dataset.projectLink = note.project;
  if(!still()){
    card.getAnimations().forEach(animation=>animation.cancel());
    card.animate([{opacity:.45,transform:"translateY(6px)"},{opacity:1,transform:"none"}],{duration:270,easing:"ease-out"});
  }
}));
