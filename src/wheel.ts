// Types
type List = {
  id: string;
  name: string;
  items: string[];
};

type WheelState = {
  currentList: List | null;
  rotation: number;
  spinning: boolean;
};

// Functions
function renderWheel(svg: SVGSVGElement, list: List) {
  svg.innerHTML = "";

  const cx = 200;
  const cy = 200;
  const r = 140;

  const anglePerSlice = 360 / list.items.length;

  list.items.forEach((item, i) => {
    const startAngle = i * anglePerSlice;
    const endAngle = startAngle + anglePerSlice;
    // slice
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", createSlicePath(cx, cy, r, startAngle, endAngle));
    path.setAttribute("fill", `hsl(${i * 50}, 70%, 60%)`);
    // text
    const midAngle = startAngle + anglePerSlice / 2;
    const { x, y } = getTextPosition(cx, cy, r, midAngle);

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", x.toString());
    text.setAttribute("y", y.toString());
    text.setAttribute("fill", "#000");
    text.setAttribute("font-size", "15");
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "middle");

    text.textContent = item;

    // rotate text to match slice
    let rotation = midAngle;
    if (rotation > 90 && rotation < 270) rotation += 180;  //flip the labels so that they face the right way; if not, half of them will be upside down
    text.setAttribute(
      "transform",
      `rotate(${midAngle}, ${x}, ${y})`
    );
    svg.appendChild(path);
    svg.appendChild(text);
  });
}

function spinWheel(svg: SVGSVGElement, state: WheelState, onFinish: (result: string) => void) {
  if (!state.currentList || state.spinning) return;

  state.spinning = true;

  const spins = 5;
  const randomOffset = Math.random() * 360;

  const finalRotation = state.rotation + spins * 360 + randomOffset;
  state.rotation = finalRotation;

  svg.style.transition = "transform 3s ease-out";
  svg.style.transform = `rotate(${finalRotation}deg)`;

  setTimeout(() => {
    state.spinning = false;

    const result = getResult(state);
    onFinish(result);
  }, 3000);
}

function createSlicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);

  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    "Z"
  ].join(" ");
}

function polarToCartesian(cx: number, cy: number, r: number, angle: number) {
  const rad = (angle-90) * Math.PI / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

function getTextPosition(cx: number, cy: number, r: number, angle: number) {
  const textRadius = r * 0.65; // pull inward
  return polarToCartesian(cx, cy, textRadius, angle);
}

function getResult(state: WheelState): string {
  if (!state.currentList) return "";

  const items = state.currentList.items;
  const anglePerSlice = 360 / items.length;

  const normalized = state.rotation % 360;
  const result = Math.floor((360 - normalized) / anglePerSlice) % items.length;

  return items[result] || "";
}
const listItem = document.getElementById("listItem") as HTMLInputElement;
const addItemBtn = document.getElementById("addItemBtn")!;
const itemListPV = document.getElementById("itemListPV")!;


addItemBtn.onclick = () => {
  const value = listItem.value.trim();
  if (!value) return;

  tempItems.push(value);
  listItem.value = "";

  renderPreview();
};

function renderPreview() {
  itemListPV.innerHTML = "";

  tempItems.forEach((item, index) => {
    const li = document.createElement("li");
    li.textContent = item;

    // delete button
    const delBtn = document.createElement("button");
    delBtn.textContent = "x";
    delBtn.onclick = () => {
      tempItems.splice(index, 1);
      renderPreview();
    };

    li.appendChild(delBtn);
    itemListPV.appendChild(li);
  });
}

const defaultList: List = {
  id: "default",
  name: "Default",
  items: ["A", "B", "C", "D"]
};

let tempItems: string[] = [];
let lists: List[] = [defaultList];

localStorage.setItem("lists", JSON.stringify(lists));
// Test
const svg = document.getElementById("wheel") as SVGSVGElement | null;
if (!svg) throw new Error("SVG element not found.")
const resultDiv = document.getElementById("result")!;
const spinBtn = document.getElementById("spinBtn")!;

const saveListBtn = document.getElementById("saveListBtn")!;
const listNameInput = document.getElementById("listName") as HTMLInputElement;

saveListBtn.onclick = () => {
  if (tempItems.length === 0) return;

  const newList: List = {
    id: crypto.randomUUID(),
    name: listNameInput.value || "Untitled",
    items: [...tempItems]
  };

  lists.push(newList);

  // set as current wheel
  state.currentList = newList;
  renderWheel(svg, newList);

  // reset creator
  tempItems = [];
  listNameInput.value = "";
  renderPreview();
};

const state: WheelState = {
    currentList: defaultList,
    rotation: 0,
    spinning: false
}

if (state.currentList) renderWheel(svg, state.currentList);
spinBtn.onclick = () => {
    spinWheel(svg, state, (result) => {
        resultDiv.textContent = `Result: ${result}`;
    });
}
