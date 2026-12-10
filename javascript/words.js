const inputText = document.getElementById("inputText");
const parseBtn = document.getElementById("parseBtn");
const block1 = document.getElementById("block1");
const block2 = document.getElementById("block2");
const field3 = document.getElementById("field3");

let initialColor = "";

function getRandomColor() {
    const letters = "0123456789ABCDEF";
    let color = "#";
    for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}

parseBtn.addEventListener("click", function () {
    block1.innerHTML = "";
    block2.innerHTML = "";
    field3.innerHTML = "";

    initialColor = getRandomColor();

    const rawItems = inputText.value.split(/[-–—]/);
    const items = [];

    for (let i = 0; i < rawItems.length; i++) {
    const val = rawItems[i].trim();
    if (val !== "") {
        items.push(val);
    }
    }

    const lowerWords = [];
    const upperWords = [];
    const numbers = [];

    for (let i = 0; i < items.length; i++) {
    const val = items[i];
    if (!isNaN(val)) {
        numbers.push(Number(val));
    } else {
        const firstChar = val[0];
        if (firstChar === firstChar.toLowerCase()) {
        lowerWords.push(val);
        } else {
        upperWords.push(val);
        }
    }
    }

    lowerWords.sort(function (a, b) {
    return a.localeCompare(b, "ru");
    });
    upperWords.sort(function (a, b) {
    return a.localeCompare(b, "ru");
    });
    numbers.sort(function (a, b) {
    return a - b;
    });

    const result = [];

    for (let i = 0; i < lowerWords.length; i++) {
    result.push({ key: "a" + (i + 1), val: lowerWords[i] });
    }
    for (let i = 0; i < upperWords.length; i++) {
    result.push({ key: "b" + (i + 1), val: upperWords[i] });
    }
    for (let i = 0; i < numbers.length; i++) {
    result.push({ key: "n" + (i + 1), val: numbers[i] });
    }

    for (let i = 0; i < result.length; i++) {
    const itemObj = result[i];
    const el = document.createElement("div");

    el.className = "word-item";
    el.id = "word-" + i;
    el.draggable = true;

    el.dataset.order = i;
    el.dataset.word = itemObj.val;

    el.textContent = itemObj.key + " " + itemObj.val;
    el.style.backgroundColor = initialColor;

    el.addEventListener("dragstart", dragStart);

    el.addEventListener("click", function () {
        if (el.parentNode === block1) {
        const span = document.createElement("span");
        span.textContent = el.dataset.word + " ";
        span.style.color = el.style.backgroundColor;
        field3.appendChild(span);
        }
    });

    block2.appendChild(el);
    }
});


let shiftX = 0;
let shiftY = 0;

function dragStart(e) {
    e.dataTransfer.setData("text/plain", e.target.id);
    const rect = e.target.getBoundingClientRect();
    shiftX = e.clientX - rect.left;
    shiftY = e.clientY - rect.top;
}

block1.addEventListener("dragover", function (e) {
    e.preventDefault();
});
block2.addEventListener("dragover", function (e) {
    e.preventDefault();
});

block1.addEventListener("drop", function (e) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    const el = document.getElementById(id);
    if (!el) return;

    if (el.parentNode !== block1) {
    block1.appendChild(el);
    const newColor = getRandomColor();
    el.style.backgroundColor = newColor;
    el.dataset.block1Color = newColor;
    el.style.border = "none";
    }

    const rect1 = block1.getBoundingClientRect();
    el.style.position = "absolute";
    el.style.left = (e.clientX - rect1.left - shiftX) + "px";
    el.style.top = (e.clientY - rect1.top - shiftY) + "px";
    
    const r = el.getBoundingClientRect();
    const cond = r.left >= rect1.left && r.right <= rect1.right && r.top >= rect1.top && r.bottom <= rect1.bottom;

    if (cond) {
        console.log("элемент в блоке")
    }
    else {
        console.log("элемент не в блоке")
    }
});

block2.addEventListener("drop", function (e) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    const el = document.getElementById(id);
    if (!el) return;

    el.style.position = "static";
    el.style.left = "";
    el.style.top = "";

    el.style.backgroundColor = initialColor;

    if (el.dataset.block1Color) {
    el.style.border = "3px solid " + el.dataset.block1Color;
    }

    const currentOrder = Number(el.dataset.order);
    const children = block2.children;
    let inserted = false;

    for (let i = 0; i < children.length; i++) {
    const childOrder = Number(children[i].dataset.order);
    if (currentOrder < childOrder) {
        block2.insertBefore(el, children[i]);
        inserted = true;
        break;
    }
    }

    if (!inserted) {
    block2.appendChild(el);
    }
});
