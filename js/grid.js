class Grid {
    constructor(size = 20) {
        this.size = size;
        this.cells = [];
        this.cellElements = [];
        this.startPosition = null;
        this.endPosition = null;
        this.weights = new Map(); 
        this.gridElement = document.getElementById('grid');
        this.isRunning = false;
        this.isDragging = false;
        this.currentTool = 'start';

        this.initialize();
    }

    initialize() {
        this.gridElement.innerHTML = '';
        this.gridElement.style.gridTemplateColumns = `repeat(${this.size}, 1fr)`;
        this.gridElement.style.gridTemplateRows = `repeat(${this.size}, 1fr)`;

        this.cells = Array(this.size * this.size).fill(null).map(() => ({ type: 'empty' }));
        this.cellElements = [];
        this.weights.clear();

        for (let row = 0; row < this.size; row++) {
            for (let col = 0; col < this.size; col++) {
                const cell = createCellElement(row, col);
                this.gridElement.appendChild(cell);
                this.cellElements.push(cell);

                cell.addEventListener('mousedown', (e) => this.handleMouseDown(e, row, col));
                cell.addEventListener('mouseenter', (e) => this.handleMouseEnter(e, row, col));
                cell.addEventListener('mouseup', () => this.handleMouseUp());
            }
        }

        document.addEventListener('mouseup', () => {
            this.isDragging = false;
        });

        this.setCell(1, 1, 'start');
        this.setCell(this.size - 2, this.size - 2, 'end');
    }

    handleMouseDown(e, row, col) {
        if (this.isRunning) return;

        e.preventDefault();
        this.isDragging = true;

        this.applyTool(row, col);
    }

    handleMouseEnter(e, row, col) {
        if (!this.isDragging || this.isRunning) return;

        e.preventDefault();
        this.applyTool(row, col);
    }

    handleMouseUp() {
        this.isDragging = false;
    }

    applyTool(row, col) {
        const index = coordToIndex(row, col, this.size);
        const currentCell = this.cells[index];

        if (this.currentTool === 'start' && this.startPosition) {
            this.setCell(this.startPosition.row, this.startPosition.col, 'empty');
        } else if (this.currentTool === 'end' && this.endPosition) {
            this.setCell(this.endPosition.row, this.endPosition.col, 'empty');
        }

        if (this.currentTool === 'erase') {
            this.setCell(row, col, 'empty');
            this.weights.delete(`${row},${col}`);
        } else {
            this.setCell(row, col, this.currentTool);
        }
    }

    setCell(row, col, type, weight = 1) {
        if (!isValidCoordinate(row, col, this.size)) return;

        const index = coordToIndex(row, col, this.size);
        const cell = this.cells[index];
        const element = this.cellElements[index];

        if (type === 'start') {
            this.startPosition = { row, col };
        } else if (type === 'end') {
            this.endPosition = { row, col };
        } else if (cell.type === 'start' && this.startPosition && 
                   this.startPosition.row === row && this.startPosition.col === col) {
            this.startPosition = null;
        } else if (cell.type === 'end' && this.endPosition && 
                   this.endPosition.row === row && this.endPosition.col === col) {
            this.endPosition = null;
        }

        cell.type = type;

        if (type === 'weighted') {
            this.weights.set(`${row},${col}`, weight);
            element.style.setProperty('--weight-opacity', Math.min(weight / 10, 0.9));
        } else {
            this.weights.delete(`${row},${col}`);
        }

        element.className = 'cell';
        if (type !== 'empty') {
            element.classList.add(type);
        }
    }

    getCellType(row, col) {
        if (!isValidCoordinate(row, col, this.size)) return null;

        const index = coordToIndex(row, col, this.size);
        return this.cells[index].type;
    }

    getCellWeight(row, col) {
        const key = `${row},${col}`;
        return this.weights.has(key) ? this.weights.get(key) : 1;
    }

    resetVisualization() {
        this.isRunning = false;

        for (let i = 0; i < this.cells.length; i++) {
            const cell = this.cells[i];
            const element = this.cellElements[i];
            const { row, col } = indexToCoord(i, this.size);
            const key = `${row},${col}`;

            if (cell.type === 'visited' || cell.type === 'path' || cell.type === 'frontier') {
                if (this.weights.has(key)) {
                    cell.type = 'weighted';
                    element.className = 'cell weighted';
                    element.style.setProperty('--weight-opacity', Math.min(this.weights.get(key) / 10, 0.9));
                } else {
                    cell.type = 'empty';
                    element.className = 'cell';
                }
            }

            element.classList.remove('animating');

            const fValue = element.querySelector('.cell-value.f');
            const gValue = element.querySelector('.cell-value.g');
            const hValue = element.querySelector('.cell-value.h');

            if (fValue) fValue.textContent = '';
            if (gValue) gValue.textContent = '';
            if (hValue) hValue.textContent = '';
        }

        document.getElementById('steps-count').textContent = '0';
        document.getElementById('path-length').textContent = '0';

        updateStatus('Gotowy');
    }

    clearGrid() {

        this.isRunning = false;

        for (let i = 0; i < this.cells.length; i++) {
            const { row, col } = indexToCoord(i, this.size);
            const element = this.cellElements[i];

            this.cells[i] = { type: 'empty' };

            element.className = 'cell';
            element.classList.remove('animating');

            const fValue = element.querySelector('.cell-value.f');
            const gValue = element.querySelector('.cell-value.g');
            const hValue = element.querySelector('.cell-value.h');

            if (fValue) fValue.textContent = '';
            if (gValue) gValue.textContent = '';
            if (hValue) hValue.textContent = '';
        }

        this.startPosition = null;
        this.endPosition = null;

        this.weights.clear();

        document.getElementById('steps-count').textContent = '0';
        document.getElementById('path-length').textContent = '0';

        updateStatus('Gotowy');
    }

    resize(newSize) {
        this.size = newSize;
        this.initialize();
    }

    visualizeVisited(row, col, costs = {}) {
        if (!isValidCoordinate(row, col, this.size)) return;

        const index = coordToIndex(row, col, this.size);
        const cell = this.cells[index];
        const element = this.cellElements[index];

        if (cell.type === 'start' || cell.type === 'end') {
            return;
        }

        cell.type = 'visited';
        element.className = 'cell visited';
        element.classList.add('animating');

        if (costs) {
            const fValue = element.querySelector('.cell-value.f');
            const gValue = element.querySelector('.cell-value.g');
            const hValue = element.querySelector('.cell-value.h');

            if (costs.f !== undefined) fValue.textContent = formatNumber(costs.f);
            if (costs.g !== undefined) gValue.textContent = formatNumber(costs.g);
            if (costs.h !== undefined) hValue.textContent = formatNumber(costs.h);
        }

        const stepsCount = document.getElementById('steps-count');
        stepsCount.textContent = (parseInt(stepsCount.textContent) + 1).toString();

        setTimeout(() => {
            element.classList.remove('animating');
        }, 500);
    }

    visualizeFrontier(row, col, costs = {}) {
        if (!isValidCoordinate(row, col, this.size)) return;

        const index = coordToIndex(row, col, this.size);
        const cell = this.cells[index];
        const element = this.cellElements[index];

        if (cell.type === 'start' || cell.type === 'end') {
            return;
        }

        cell.type = 'frontier';
        element.className = 'cell frontier';

        if (costs) {
            const fValue = element.querySelector('.cell-value.f');
            const gValue = element.querySelector('.cell-value.g');
            const hValue = element.querySelector('.cell-value.h');

            if (costs.f !== undefined) fValue.textContent = formatNumber(costs.f);
            if (costs.g !== undefined) gValue.textContent = formatNumber(costs.g);
            if (costs.h !== undefined) hValue.textContent = formatNumber(costs.h);
        }
    }

    visualizePath(row, col) {
        if (!isValidCoordinate(row, col, this.size)) return;

        const index = coordToIndex(row, col, this.size);
        const cell = this.cells[index];
        const element = this.cellElements[index];

        if (cell.type === 'start' || cell.type === 'end') {
            return;
        }

        cell.type = 'path';

        element.offsetHeight;

        element.className = 'cell path';
        element.classList.add('animating');

        const pathLength = document.getElementById('path-length');
        pathLength.textContent = (parseInt(pathLength.textContent) + 1).toString();

        setTimeout(() => {
            if (element.classList.contains('animating')) {
                element.classList.remove('animating');
            }
        }, 500);
    }

    setTool(tool) {
        this.currentTool = tool;
    }

    isReadyToRun() {
        if (!this.startPosition) {
            return { isReady: false, message: 'Ustaw punkt startowy!' };
        }

        if (!this.endPosition) {
            return { isReady: false, message: 'Ustaw punkt końcowy!' };
        }

        return { isReady: true };
    }
}

window.Grid = Grid;