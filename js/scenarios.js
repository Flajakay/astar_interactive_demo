class Scenarios {

    constructor(grid) {
        this.grid = grid;
    }

    async generateMaze() {

        this.grid.clearGrid();

        this.grid.setCell(1, 1, 'start');
        this.grid.setCell(this.grid.size - 2, this.grid.size - 2, 'end');

        for (let i = 0; i < this.grid.size; i++) {
            this.grid.setCell(0, i, 'wall');
            this.grid.setCell(this.grid.size - 1, i, 'wall');
            this.grid.setCell(i, 0, 'wall');
            this.grid.setCell(i, this.grid.size - 1, 'wall');
        }

        await this.recursiveDivision(1, 1, this.grid.size - 2, this.grid.size - 2);

        updateStatus('Wygenerowano labirynt', 'success');
    }

    async recursiveDivision(x, y, width, height) {
        if (width < 3 || height < 3) {
            return;
        }

        const divideHorizontally = width <= height ? true : Math.random() > 0.5;

        if (divideHorizontally) {

            const wallY = y + Math.floor(Math.random() * (height - 2)) + 1;
            const passageX = x + Math.floor(Math.random() * width);

            for (let i = x; i < x + width; i++) {
                if (i != passageX) {

                    const isStart = areEqual({ row: wallY, col: i }, this.grid.startPosition);
                    const isEnd = areEqual({ row: wallY, col: i }, this.grid.endPosition);

                    if (!isStart && !isEnd) {
                        this.grid.setCell(wallY, i, 'wall');
                    }
                }
            }

            await this.recursiveDivision(x, y, width, wallY - y);
            await this.recursiveDivision(x, wallY + 1, width, height - (wallY - y + 1));

        } else {

            const wallX = x + Math.floor(Math.random() * (width - 2)) + 1;
            const passageY = y + Math.floor(Math.random() * height);

            for (let i = y; i < y + height; i++) {
                if (i != passageY) {

                    const isStart = areEqual({ row: i, col: wallX }, this.grid.startPosition);
                    const isEnd = areEqual({ row: i, col: wallX }, this.grid.endPosition);

                    if (!isStart && !isEnd) {
                        this.grid.setCell(i, wallX, 'wall');
                    }
                }
            }

            await this.recursiveDivision(x, y, wallX - x, height);
            await this.recursiveDivision(wallX + 1, y, width - (wallX - x + 1), height);
        }
    }

    generateRandomObstacles(density = 30) {

        this.grid.clearGrid();

        this.grid.setCell(1, 1, 'start');
        this.grid.setCell(this.grid.size - 2, this.grid.size - 2, 'end');

        const totalCells = this.grid.size * this.grid.size;
        const obstacleCount = Math.floor(totalCells * density / 100);

        let placedObstacles = 0;

        while (placedObstacles < obstacleCount) {
            const row = getRandomInt(0, this.grid.size - 1);
            const col = getRandomInt(0, this.grid.size - 1);

            if (areEqual({ row, col }, this.grid.startPosition) || 
                areEqual({ row, col }, this.grid.endPosition)) {
                continue;
            }

            if (this.grid.getCellType(row, col) === 'wall') {
                continue;
            }

            this.grid.setCell(row, col, 'wall');
            placedObstacles++;
        }

        updateStatus('Wygenerowano losowe przeszkody', 'success');
    }

    generateWeightedTerrain() {

        this.grid.clearGrid();

        this.grid.setCell(1, 1, 'start');
        this.grid.setCell(this.grid.size - 2, this.grid.size - 2, 'end');

        this.generateTerrainFeature('mountain');
        this.generateTerrainFeature('water');
        this.generateTerrainFeature('forest');

        updateStatus('Wygenerowano teren z wagami', 'success');
    }

    generateTerrainFeature(type) {
        let weight;
        let count;

        switch (type) {
            case 'mountain':
                weight = 5;
                count = Math.floor(this.grid.size * this.grid.size * 0.1);
                break;
            case 'water':
                weight = 8;
                count = Math.floor(this.grid.size * this.grid.size * 0.05);
                break;
            case 'forest':
                weight = 3;
                count = Math.floor(this.grid.size * this.grid.size * 0.15);
                break;
            default:
                weight = 2;
                count = Math.floor(this.grid.size * this.grid.size * 0.1);
        }

        const seedPoints = [];
        for (let i = 0; i < Math.floor(this.grid.size / 5); i++) {
            seedPoints.push({
                row: getRandomInt(1, this.grid.size - 2),
                col: getRandomInt(1, this.grid.size - 2)
            });
        }

        let placedCells = 0;

        for (const seed of seedPoints) {

            if (areEqual(seed, this.grid.startPosition) || areEqual(seed, this.grid.endPosition)) {
                continue;
            }

            this.grid.setCell(seed.row, seed.col, 'weighted', weight);
            placedCells++;

            this.expandTerrain(seed.row, seed.col, weight, Math.floor(count / seedPoints.length));
        }
    }

    expandTerrain(row, col, weight, count, depth = 0) {
        if (depth > 10 || count <= 0) {
            return;
        }

        const directions = [
            [-1, 0], [1, 0], [0, -1], [0, 1], 
            [-1, -1], [-1, 1], [1, -1], [1, 1] 
        ];

        const shuffledDirections = shuffleArray(directions);

        for (const [dr, dc] of shuffledDirections) {
            const newRow = row + dr;
            const newCol = col + dc;

            if (!isValidCoordinate(newRow, newCol, this.grid.size)) {
                continue;
            }

            if (areEqual({ row: newRow, col: newCol }, this.grid.startPosition) || 
                areEqual({ row: newRow, col: newCol }, this.grid.endPosition)) {
                continue;
            }

            const cellType = this.grid.getCellType(newRow, newCol);
            if (cellType !== 'empty') {
                continue;
            }

            const probability = 0.8 - depth * 0.07;
            if (Math.random() < probability) {

                const variation = getRandomInt(-1, 1);
                const newWeight = Math.max(1, weight + variation);

                this.grid.setCell(newRow, newCol, 'weighted', newWeight);
                count--;

                if (count > 0) {
                    this.expandTerrain(newRow, newCol, newWeight, count, depth + 1);
                }
            }
        }
    }
}

window.Scenarios = Scenarios;