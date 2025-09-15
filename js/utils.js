function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

function createCellElement(row, col) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.row = row;
    cell.dataset.col = col;

    const fValue = document.createElement('span');
    fValue.className = 'cell-value f';

    const gValue = document.createElement('span');
    gValue.className = 'cell-value g';

    const hValue = document.createElement('span');
    hValue.className = 'cell-value h';

    cell.appendChild(fValue);
    cell.appendChild(gValue);
    cell.appendChild(hValue);

    return cell;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function getSpeedDelay(sliderValue) {

    return 500 - ((sliderValue - 1) / 99 * 490);
}

function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

function getRandomInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function updateStatus(text, className) {
    const statusElement = document.getElementById('status-text');
    statusElement.textContent = text;

    statusElement.className = '';

    if (className) {
        statusElement.classList.add(className);
    }
}

function formatNumber(num) {
    return Number(num).toFixed(1);
}

function isValidCoordinate(row, col, gridSize) {
    return row >= 0 && row < gridSize && col >= 0 && col < gridSize;
}

function coordToIndex(row, col, gridSize) {
    return row * gridSize + col;
}

function indexToCoord(index, gridSize) {
    return {
        row: Math.floor(index / gridSize),
        col: index % gridSize
    };
}

function areEqual(a, b) {
    return a.row === b.row && a.col === b.col;
}