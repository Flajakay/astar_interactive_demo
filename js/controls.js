class Controls {

    constructor(grid, astar, scenarios) {
        this.grid = grid;
        this.astar = astar;
        this.scenarios = scenarios;

        this.initializeControls();
    }

    initializeControls() {

        const startTool = document.getElementById('start-tool');
        const endTool = document.getElementById('end-tool');
        const wallTool = document.getElementById('wall-tool');
        const eraseTool = document.getElementById('erase-tool');

        startTool.addEventListener('click', () => this.selectTool('start'));
        endTool.addEventListener('click', () => this.selectTool('end'));
        wallTool.addEventListener('click', () => this.selectTool('wall'));
        eraseTool.addEventListener('click', () => this.selectTool('erase'));

        const startButton = document.getElementById('start-button');
        const resetButton = document.getElementById('reset-button');
        const clearButton = document.getElementById('clear-button');

        startButton.addEventListener('click', () => this.startAlgorithm());
        resetButton.addEventListener('click', () => this.resetVisualization());
        clearButton.addEventListener('click', () => this.clearGrid());

        const mazeButton = document.getElementById('maze-button');
        const obstaclesButton = document.getElementById('obstacles-button');
        const weightedButton = document.getElementById('weighted-button');

        mazeButton.addEventListener('click', () => this.generateMaze());
        obstaclesButton.addEventListener('click', () => this.generateObstacles());
        weightedButton.addEventListener('click', () => this.generateWeightedTerrain());

        const heuristicSelect = document.getElementById('heuristic-select');
        const allowDiagonal = document.getElementById('allow-diagonal');

        heuristicSelect.addEventListener('change', () => {
            this.astar.setHeuristic(heuristicSelect.value);
        });

        allowDiagonal.addEventListener('change', () => {
            this.astar.setAllowDiagonal(allowDiagonal.checked);
        });





        const gridSize = document.getElementById('grid-size');
        gridSize.addEventListener('change', () => {
            const newSize = parseInt(gridSize.value);
            this.grid.resize(newSize);
        });

        this.initializeTooltips();

        heuristicSelect.addEventListener('change', () => {
            this.updateHeuristicDescription(heuristicSelect.value);
        });

        this.updateHeuristicDescription(heuristicSelect.value);
    }

    selectTool(tool) {

        this.grid.setTool(tool);

        const toolButtons = document.querySelectorAll('.tool-button');
        toolButtons.forEach(button => {
            button.classList.remove('selected');
        });

        const selectedButton = document.getElementById(`${tool}-tool`);
        if (selectedButton) {
            selectedButton.classList.add('selected');
        }
    }

    startAlgorithm() {
        if (this.astar.isRunning) {

            this.astar.stop();
            document.getElementById('start-button').innerHTML = '<i class="fas fa-play"></i> Rozpocznij';
            return;
        }

        const { isReady, message } = this.grid.isReadyToRun();
        if (!isReady) {
            updateStatus(message, 'error');
            return;
        }

        document.getElementById('start-button').innerHTML = '<i class="fas fa-stop"></i> Zatrzymaj';

        this.astar.run().then(() => {

            document.getElementById('start-button').innerHTML = '<i class="fas fa-play"></i> Rozpocznij';
        });
    }

    resetVisualization() {
        if (this.astar.isRunning) {
            this.astar.stop();
        }
        
        this.astar.shouldStop = false;
        this.grid.isRunning = false;
        document.getElementById('start-button').innerHTML = '<i class="fas fa-play"></i> Rozpocznij';
        
        this.grid.resetVisualization();
        updateStatus('Zresetowano wizualizację');
    }

    clearGrid() {
        if (this.astar.isRunning) {
            this.astar.stop();
        }

        this.astar.shouldStop = false;
        this.grid.isRunning = false;
        document.getElementById('start-button').innerHTML = '<i class="fas fa-play"></i> Rozpocznij';

        this.grid.clearGrid();
        updateStatus('Wyczyszczono siatkę');
    }

    async generateMaze() {
        if (this.astar.isRunning) {
            this.astar.stop();
            document.getElementById('start-button').innerHTML = '<i class="fas fa-play"></i> Rozpocznij';
        }

        updateStatus('Generowanie labiryntu...');
        await this.scenarios.generateMaze();
    }

    generateObstacles() {
        if (this.astar.isRunning) {
            this.astar.stop();
            document.getElementById('start-button').innerHTML = '<i class="fas fa-play"></i> Rozpocznij';
        }

        this.scenarios.generateRandomObstacles(30);
    }

    generateWeightedTerrain() {
        if (this.astar.isRunning) {
            this.astar.stop();
            document.getElementById('start-button').innerHTML = '<i class="fas fa-play"></i> Rozpocznij';
        }

        this.scenarios.generateWeightedTerrain();
    }

    initializeTooltips() {

        const heuristicLabel = document.querySelector('label[for="heuristic-select"]');
        this.createTooltip(heuristicLabel, 'Heurystyka to szacowany koszt dotarcia do celu. Różne heurystyki mogą dawać różne wyniki.');

        const diagonalLabel = document.querySelector('label[for="allow-diagonal"]');
        this.createTooltip(diagonalLabel, 'Pozwala na ruch po przekątnej pomiędzy komórkami.');    }

    createTooltip(element, text) {
        const tooltip = document.createElement('span');
        tooltip.className = 'tooltip';

        const icon = document.createElement('i');
        icon.className = 'fas fa-info-circle tooltip-icon';

        const tooltipText = document.createElement('span');
        tooltipText.className = 'tooltip-text';
        tooltipText.textContent = text;

        tooltip.appendChild(icon);
        tooltip.appendChild(tooltipText);

        element.appendChild(tooltip);
    }

    updateHeuristicDescription(heuristicType) {
        const description = window.Heuristics.getDescription(heuristicType);

        let descElement = document.getElementById('heuristic-description');

        if (!descElement) {
            descElement = document.createElement('div');
            descElement.id = 'heuristic-description';
            descElement.className = 'heuristic-info';
            descElement.style.marginTop = '10px';
            descElement.style.padding = '10px';
            descElement.style.backgroundColor = '#f8f9fa';
            descElement.style.borderRadius = '4px';
            descElement.style.fontSize = '0.9rem';
            descElement.style.lineHeight = '1.4';

            const heuristicSelect = document.getElementById('heuristic-select');
            const parentPanel = heuristicSelect.closest('.control-panel');
            
            if (parentPanel) {
                parentPanel.appendChild(descElement);
            }
        }

        if (descElement) {
            const heuristicNames = {
                'manhattan': 'Manhattan',
                'euclidean': 'Euklidesowa', 
                'chebyshev': 'Czebyszew',
                'octile': 'Oktylowa'
            };
            
            descElement.innerHTML = `<strong>Aktualna heurystyka (${heuristicNames[heuristicType] || heuristicType}):</strong><br>${description}`;
        }
    }
}

window.Controls = Controls;