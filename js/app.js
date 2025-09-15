document.addEventListener('DOMContentLoaded', () => {

    const gridSizeElement = document.getElementById('grid-size');
    const initialSize = parseInt(gridSizeElement.value);
    const grid = new Grid(initialSize);

    const astar = new AStar(grid);

    const scenarios = new Scenarios(grid);

    const controls = new Controls(grid, astar, scenarios);

    window.grid = grid;
    window.astar = astar;
    window.scenarios = scenarios;
    window.controls = controls;

    controls.selectTool('start');

    const heuristicSelect = document.getElementById('heuristic-select');
    astar.setHeuristic(heuristicSelect.value);

    const allowDiagonal = document.getElementById('allow-diagonal');
    astar.setAllowDiagonal(allowDiagonal.checked);


    document.addEventListener('keydown', (e) => {

        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
            return;
        }

        switch (e.key) {
            case 's':

                controls.selectTool('start');
                break;
            case 'e':

                controls.selectTool('end');
                break;
            case 'w':

                controls.selectTool('wall');
                break;
            case 'd':

                controls.selectTool('erase');
                break;
            case ' ':

                e.preventDefault(); 
                controls.startAlgorithm();
                break;
            case 'r':

                controls.resetVisualization();
                break;
            case 'c':

                controls.clearGrid();
                break;
            case 'm':

                controls.generateMaze();
                break;
            case 'o':

                controls.generateObstacles();
                break;
            case 't':

                controls.generateWeightedTerrain();
                break;
        }
    });
});