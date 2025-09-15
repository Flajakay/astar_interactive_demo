class AStar {

    constructor(grid) {
        this.grid = grid;
        this.heuristicType = 'manhattan';
        this.allowDiagonal = false;  
        this.weightFactor = 1.0;
        this.isRunning = false;
        this.shouldStop = false;
        this.currentTimeout = null;
    }

    cancellableSleep(ms) {
        return new Promise((resolve, reject) => {
            if (this.shouldStop) {
                resolve();
                return;
            }
            this.currentTimeout = setTimeout(() => {
                this.currentTimeout = null;
                if (this.shouldStop) {
                    reject(new Error('Cancelled'));
                } else {
                    resolve();
                }
            }, ms);
        });
    }

    setHeuristic(type) {
        this.heuristicType = type;
    }

    setAllowDiagonal(allow) {
        this.allowDiagonal = allow;
    }

    setWeightFactor(weight) {
        this.weightFactor = weight;
    }

    stop() {
        this.shouldStop = true;
        this.isRunning = false;
        if (this.currentTimeout) {
            clearTimeout(this.currentTimeout);
            this.currentTimeout = null;
        }
    }

    shouldAllowDiagonalForHeuristic() {

        if (!this.allowDiagonal) {
            return false;
        }

        switch (this.heuristicType) {
            case 'manhattan':
                return false;  
            case 'euclidean':
                return true;   
            case 'chebyshev':
                return true;   
            case 'octile':
                return true;   
            default:
                return false;
        }
    }

    getDiagonalCostForHeuristic() {
        switch (this.heuristicType) {
            case 'manhattan':

                return 2.0;
            case 'euclidean':

                return Math.sqrt(2);
            case 'chebyshev':

                return 1.0;
            case 'octile':

                return Math.sqrt(2);
            default:
                return Math.sqrt(2);
        }
    }

    getNeighbors(row, col) {
        const neighbors = [];
        const directions = [
            [-1, 0],  
            [0, 1],   
            [1, 0],   
            [0, -1]   
        ];

        const useDiagonal = this.shouldAllowDiagonalForHeuristic();

        if (useDiagonal) {
            directions.push(
                [-1, -1], 
                [-1, 1],  
                [1, 1],   
                [1, -1]   
            );
        }

        for (const [dr, dc] of directions) {
            const newRow = row + dr;
            const newCol = col + dc;

            if (!isValidCoordinate(newRow, newCol, this.grid.size)) {
                continue;
            }

            const cellType = this.grid.getCellType(newRow, newCol);

            if (cellType === 'wall') {
                continue;
            }

            let cost = 1;

            if (cellType === 'weighted') {
                cost = this.grid.getCellWeight(newRow, newCol);
            }

            if (dr !== 0 && dc !== 0) {
                cost *= this.getDiagonalCostForHeuristic();
            }

            neighbors.push([newRow, newCol, cost]);
        }

        return neighbors;
    }

    async reconstructPath(cameFrom, current, delay) {
        const path = [];
        let currentKey = `${current.row},${current.col}`;

        while (cameFrom.has(currentKey)) {
            const [row, col] = currentKey.split(',').map(Number);
            path.push({ row, col });
            currentKey = cameFrom.get(currentKey);
        }

        path.reverse();

        for (let i = 0; i < path.length; i++) {
            if (this.shouldStop) break;

            const node = path[i];

            this.grid.visualizePath(node.row, node.col);

            if (i < path.length - 1) { 
                try {
                    await this.cancellableSleep(delay);
                } catch (e) {
                    break;
                }
            }
        }

        return path.length;
    }

    async run() {
        if (!this.grid.startPosition || !this.grid.endPosition) {
            updateStatus('Ustaw punkty startowy i końcowy!', 'error');
            return;
        }

        this.isRunning = true;
        this.shouldStop = false;
        this.grid.isRunning = true;

        try {

            const speedValue = document.getElementById('speed-slider').value;
            const delay = getSpeedDelay(speedValue);

            this.grid.resetVisualization();

            const heuristic = window.Heuristics.getFunction(this.heuristicType, false);

            const start = this.grid.startPosition;
            const end = this.grid.endPosition;

            const openSet = new PriorityQueue();
            openSet.enqueue(start, 0);

            const cameFrom = new Map();

            const gScore = new Map();
            gScore.set(`${start.row},${start.col}`, 0);

            const fScore = new Map();
            fScore.set(`${start.row},${start.col}`, heuristic(start.row, start.col, end.row, end.col) * this.weightFactor);

            const visited = new Set();

            updateStatus('Szukanie ścieżki...', 'running');

            while (!openSet.isEmpty()) {
                if (this.shouldStop) {
                    updateStatus('Przerwano', 'error');
                    return;
                }

                const current = openSet.dequeue();
                const currentKey = `${current.row},${current.col}`;

                if (current.row === end.row && current.col === end.col) {
                    updateStatus('Znaleziono ścieżkę!', 'success');

                    await this.reconstructPath(cameFrom, current, delay);
                    return;
                }

                if (visited.has(currentKey)) {
                    continue;
                }

                visited.add(currentKey);

                if (!(current.row === start.row && current.col === start.col) && 
                    !(current.row === end.row && current.col === end.col)) {
                    this.grid.visualizeVisited(current.row, current.col, {
                        f: fScore.get(currentKey),
                        g: gScore.get(currentKey),
                        h: fScore.get(currentKey) - gScore.get(currentKey)
                    });
                    try {
                        await this.cancellableSleep(delay);
                    } catch (e) {
                        updateStatus('Przerwano', 'error');
                        return;
                    }
                }

                const neighbors = this.getNeighbors(current.row, current.col);

                for (const [neighborRow, neighborCol, cost] of neighbors) {
                    const neighborKey = `${neighborRow},${neighborCol}`;

                    if (visited.has(neighborKey)) {
                        continue;
                    }

                    const tentativeGScore = gScore.get(currentKey) + cost;

                    if (!gScore.has(neighborKey) || tentativeGScore < gScore.get(neighborKey)) {

                        cameFrom.set(neighborKey, currentKey);
                        gScore.set(neighborKey, tentativeGScore);

                        const h = heuristic(neighborRow, neighborCol, end.row, end.col) * this.weightFactor;
                        fScore.set(neighborKey, tentativeGScore + h);

                        openSet.enqueue({ row: neighborRow, col: neighborCol }, tentativeGScore + h);

                        if (!(neighborRow === end.row && neighborCol === end.col)) {
                            this.grid.visualizeFrontier(neighborRow, neighborCol, {
                                f: tentativeGScore + h,
                                g: tentativeGScore,
                                h: h
                            });
                        }
                    }
                }
            }

            updateStatus('Nie znaleziono ścieżki!', 'error');

        } finally {
            this.isRunning = false;
            this.grid.isRunning = false;
        }
    }
}

class PriorityQueue {
    constructor() {
        this.elements = [];
    }

    enqueue(element, priority) {
        this.elements.push({ element, priority });
        this.elements.sort((a, b) => a.priority - b.priority);
    }

    dequeue() {
        return this.elements.shift().element;
    }

    isEmpty() {
        return this.elements.length === 0;
    }
}

window.AStar = AStar;
window.PriorityQueue = PriorityQueue;