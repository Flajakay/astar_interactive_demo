class HeuristicComparator {
    constructor() {
        this.heuristics = ['manhattan', 'euclidean', 'chebyshev', 'octile'];
        this.results = [];
        this.isRunning = false;
        this.currentTest = 0;
        this.totalTests = 0;
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        console.log('Inicjalizacja event listeners dla porównania...');
        
        const compareButton = document.getElementById('compare-button');
        const modal = document.getElementById('comparison-modal');
        const closeModal = document.querySelector('.close-modal');
        
        console.log('compareButton:', compareButton);
        console.log('modal:', modal);
        console.log('closeModal:', closeModal);

        if (compareButton) {
            compareButton.addEventListener('click', () => {
                console.log('Kliknięto przycisk porównania!');
                this.startComparison();
            });
            console.log('Event listener dodany do przycisku porównania');
        } else {
            console.error('Nie znaleziono przycisku compare-button!');
        }
        
        if (closeModal && modal) {
            closeModal.addEventListener('click', (e) => {
                console.log('Kliknięto przycisk zamknięcia modala!');
                e.preventDefault();
                e.stopPropagation();
                this.closeModal();
            });
            console.log('Event listener dodany do przycisku zamknięcia');
        } else {
            console.error('Nie znaleziono przycisku zamknięcia lub modala!');
        }

        window.addEventListener('click', (event) => {
            if (event.target === modal) {
                console.log('Kliknięto w tło modala - zamykanie');
                this.closeModal();
            }
        });
        
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && modal && modal.style.display === 'block') {
                console.log('Naciśnięto ESC - zamykanie modala');
                this.closeModal();
            }
        });
    }
    
    closeModal() {
        const modal = document.getElementById('comparison-modal');
        if (modal) {
            console.log('Zamykanie modala...');
            modal.style.display = 'none';
            modal.classList.remove('modal-visible');
            this.isRunning = false;
            
            if (window.astar) {
                window.astar.stop();
            }
        }
    }

    async startComparison() {
        console.log('startComparison wywołane!');
        console.log('window.grid:', window.grid);
        console.log('window.grid.startPosition:', window.grid?.startPosition);
        console.log('window.grid.endPosition:', window.grid?.endPosition);
        
        if (!window.grid.startPosition || !window.grid.endPosition) {
            console.log('Brak punktów startowego lub końcowego');
            updateStatus('Ustaw punkty startowy i końcowy przed porównaniem!', 'error');
            return;
        }

        if (this.isRunning) {
            console.log('Porównanie już trwa');
            return;
        }

        console.log('Rozpoczynanie porównania...');
        this.isRunning = true;
        this.results = [];
        this.currentTest = 0;
        this.totalTests = this.heuristics.length;

        const modal = document.getElementById('comparison-modal');
        const progressContainer = document.getElementById('comparison-progress');
        const resultsContainer = document.getElementById('comparison-results');
        
        if (modal) {
            modal.style.display = 'block';
            modal.classList.add('modal-visible');
            console.log('Modal został pokazany');
        } else {
            console.error('Modal nie istnieje!');
            return;
        }
        progressContainer.style.display = 'block';
        resultsContainer.style.display = 'none';

        const originalHeuristic = window.astar.heuristicType;
        const originalSpeed = document.getElementById('speed-slider').value;
        
        document.getElementById('speed-slider').value = 100;

        try {
            for (const heuristic of this.heuristics) {
                await this.testHeuristic(heuristic);
                this.currentTest++;
                this.updateProgress();
            }

            this.displayResults();
        } catch (error) {
            console.error('Błąd podczas porównania:', error);
            updateStatus('Błąd podczas porównania heurystyk', 'error');
        } finally {
            window.astar.setHeuristic(originalHeuristic);
            document.getElementById('speed-slider').value = originalSpeed;
            document.getElementById('heuristic-select').value = originalHeuristic;
            
            progressContainer.style.display = 'none';
            resultsContainer.style.display = 'block';
            this.isRunning = false;
        }
    }

    async testHeuristic(heuristicType) {
        return new Promise(async (resolve) => {
            const progressText = document.getElementById('progress-text');
            progressText.textContent = `Testowanie heurystyki: ${this.getHeuristicName(heuristicType)}...`;

            window.grid.resetVisualization();
            
            window.astar.setHeuristic(heuristicType);
            document.getElementById('heuristic-select').value = heuristicType;

            const startTime = performance.now();
            let steps = 0;
            let pathLength = 0;
            let success = false;
            let error = null;

            try {
                const testAStar = new window.AStar(window.grid);
                testAStar.setHeuristic(heuristicType);
                testAStar.setAllowDiagonal(window.astar.allowDiagonal);
                testAStar.setWeightFactor(window.astar.weightFactor);

                const result = await this.runSilentAStar(testAStar);
                
                if (result.success) {
                    steps = result.steps;
                    pathLength = result.pathLength;
                    success = true;
                } else {
                    error = 'Nie znaleziono ścieżki';
                }
            } catch (e) {
                error = e.message;
                console.error(`Błąd dla heurystyki ${heuristicType}:`, e);
            }

            const endTime = performance.now();
			const executionTime = Math.max(1, Math.round(endTime - startTime));

            this.results.push({
                heuristic: heuristicType,
                name: this.getHeuristicName(heuristicType),
                steps: steps,
                pathLength: pathLength,
                time: executionTime,
                success: success,
                error: error
            });

            resolve();
        });
    }

    async runSilentAStar(astarInstance) {
        return new Promise(async (resolve) => {
            const heuristic = window.Heuristics.getFunction(astarInstance.heuristicType, false);
            const start = window.grid.startPosition;
            const end = window.grid.endPosition;

            const openSet = new window.PriorityQueue();
            openSet.enqueue(start, 0);

            const cameFrom = new Map();
            const gScore = new Map();
            gScore.set(`${start.row},${start.col}`, 0);

            const fScore = new Map();
            fScore.set(`${start.row},${start.col}`, heuristic(start.row, start.col, end.row, end.col) * astarInstance.weightFactor);

            const visited = new Set();
            let steps = 0;

            while (!openSet.isEmpty()) {
                const current = openSet.dequeue();
                const currentKey = `${current.row},${current.col}`;
                steps++;

                if (current.row === end.row && current.col === end.col) {
                    const pathLength = this.calculatePathLength(cameFrom, current);
                    resolve({ success: true, steps: steps, pathLength: pathLength });
                    return;
                }

                if (visited.has(currentKey)) {
                    continue;
                }

                visited.add(currentKey);

                const neighbors = astarInstance.getNeighbors(current.row, current.col);

                for (const [neighborRow, neighborCol, cost] of neighbors) {
                    const neighborKey = `${neighborRow},${neighborCol}`;

                    if (visited.has(neighborKey)) {
                        continue;
                    }

                    const tentativeGScore = gScore.get(currentKey) + cost;

                    if (!gScore.has(neighborKey) || tentativeGScore < gScore.get(neighborKey)) {
                        cameFrom.set(neighborKey, currentKey);
                        gScore.set(neighborKey, tentativeGScore);

                        const h = heuristic(neighborRow, neighborCol, end.row, end.col) * astarInstance.weightFactor;
                        fScore.set(neighborKey, tentativeGScore + h);

                        openSet.enqueue({ row: neighborRow, col: neighborCol }, tentativeGScore + h);
                    }
                }
            }

            resolve({ success: false, steps: steps, pathLength: 0 });
        });
    }

    calculatePathLength(cameFrom, current) {
        let length = 0;
        let currentKey = `${current.row},${current.col}`;

        while (cameFrom.has(currentKey)) {
            const [currentRow, currentCol] = currentKey.split(',').map(Number);
            const parentKey = cameFrom.get(currentKey);
            const [parentRow, parentCol] = parentKey.split(',').map(Number);

            const isDiagonal = Math.abs(currentRow - parentRow) === 1 && Math.abs(currentCol - parentCol) === 1;
            const cellType = window.grid.getCellType(currentRow, currentCol);
            let cost = 1;

            if (cellType === 'weighted') {
                cost = window.grid.getCellWeight(currentRow, currentCol);
            }

            if (isDiagonal) {
                cost *= Math.sqrt(2);
            }

            length += cost;
            currentKey = parentKey;
        }

        return Math.round(length * 100) / 100; // Zaokrąglij do 2 miejsc po przecinku
    }

    updateProgress() {
        const progressFill = document.getElementById('progress-fill');
        const percentage = (this.currentTest / this.totalTests) * 100;
        progressFill.style.width = `${percentage}%`;
    }


    initializeTooltips() {
        const tooltipContainers = document.querySelectorAll('.tooltip-container');
        
        tooltipContainers.forEach(container => {
            container.style.position = 'relative';
            container.style.cursor = 'help';
            
            container.addEventListener('mouseenter', (e) => {
                const tooltip = document.createElement('div');
                tooltip.className = 'custom-tooltip';
                tooltip.innerHTML = e.target.getAttribute('title').replace(/\\n/g, '<br>');
                e.target.setAttribute('data-original-title', e.target.getAttribute('title'));
                e.target.removeAttribute('title');
                
                document.body.appendChild(tooltip);
                
                const rect = e.target.getBoundingClientRect();
                tooltip.style.left = (rect.left + rect.width / 2) + 'px';
                tooltip.style.top = (rect.top - 10) + 'px';
                tooltip.style.transform = 'translate(-50%, -100%)';
            });
            
            container.addEventListener('mouseleave', (e) => {
                const tooltip = document.querySelector('.custom-tooltip');
                if (tooltip) {
                    tooltip.remove();
                }
                e.target.setAttribute('title', e.target.getAttribute('data-original-title'));
            });
        });
    }


	displayResults() {
		const tbody = document.getElementById('results-body');
		tbody.innerHTML = '';

		const successfulResults = this.results.filter(r => r.success);
		const bestSteps = Math.min(...successfulResults.map(r => r.steps));
		const bestTime = Math.min(...successfulResults.map(r => r.time));
		const bestPath = Math.min(...successfulResults.map(r => r.pathLength));

		const scoredResults = successfulResults.map(result => {
			const stepsScore = bestSteps / result.steps; // 1.0 = najlepsze, <1.0 = gorsze
			
			let timeScore;
			if (result.time === 0 || bestTime === 0) {
				timeScore = 1.0;
			} else {
				timeScore = bestTime / result.time;
			}
			
			const pathScore = bestPath / result.pathLength;
			
			const weights = {
				steps: 0.5,    
				time: 0.1,     
				path: 0.4      
			};
			
			const validStepsScore = isFinite(stepsScore) ? stepsScore : 1.0;
			const validTimeScore = isFinite(timeScore) ? timeScore : 1.0;
			const validPathScore = isFinite(pathScore) ? pathScore : 1.0;
			
			const overallScore = (
				validStepsScore * weights.steps +
				validTimeScore * weights.time +
				validPathScore * weights.path
			);
			
			return {
				...result,
				stepsScore: validStepsScore,
				timeScore: validTimeScore,
				pathScore: validPathScore,
				overallScore: isFinite(overallScore) ? overallScore : 0
			};
		});

		scoredResults.sort((a, b) => b.overallScore - a.overallScore);
		const bestOverallScore = scoredResults[0]?.overallScore || 0;

		this.results.forEach(result => {
			const row = document.createElement('tr');
			
			const scoredResult = scoredResults.find(sr => sr.heuristic === result.heuristic);
			const isOptimal = scoredResult && Math.abs(scoredResult.overallScore - bestOverallScore) < 0.05;
			const isBestSteps = result.success && result.steps === bestSteps;
			const isBestTime = result.success && result.time === bestTime;
			const isBestPath = result.success && Math.abs(result.pathLength - bestPath) < 0.01;

			const optimalityTooltip = this.generateOptimalityTooltip(
				result, scoredResult, isOptimal, bestSteps, bestTime, bestPath
			);

			row.innerHTML = `
				<td><strong>${result.name}</strong></td>
				<td ${isBestSteps ? 'class="perf-excellent"' : ''}>${result.success ? result.steps : 'N/A'}</td>
				<td ${isBestPath ? 'class="perf-excellent"' : ''}>${result.success ? result.pathLength.toFixed(2) : 'N/A'}</td>
				<td ${isBestTime ? 'class="perf-excellent"' : ''}>${result.success ? result.time : 'N/A'}</td>
				<td>
					${result.success ? 
						`<span class="${isOptimal ? 'status-optimal' : 'status-suboptimal'} tooltip-container"
							   title="${optimalityTooltip}">
							${isOptimal ? 'OPTYMALNA' : 'SUBOPTYMALNA'}
							${scoredResult ? ` (${(scoredResult.overallScore * 100).toFixed(0)}%)` : ''}
							<i class="fas fa-info-circle tooltip-icon"></i>
						</span>` : 'N/A'
					}
				</td>
				<td>
					<span class="${result.success ? 'status-success' : 'status-error'}">
						${result.success ? 'SUKCES' : (result.error || 'BŁĄD')}
					</span>
				</td>
			`;
			
			tbody.appendChild(row);
		});

		this.displaySummary(scoredResults, bestSteps, bestTime, bestPath);
		this.initializeTooltips();
	}

	generateOptimalityTooltip(result, scoredResult, isOptimal, bestSteps, bestTime, bestPath) {
		if (!result.success) {
			return 'Heurystyka nie znalazła ścieżki';
		}

		if (!scoredResult) {
			return 'Błąd analizy wyników';
		}

		const stepsDiff = result.steps - bestSteps;
		const timeDiff = result.time - bestTime;
		const pathDiff = result.pathLength - bestPath;
		
		let tooltip = '';
		
		tooltip += `SZCZEGÓŁOWA ANALIZA:\\n`;
		tooltip += `• Kroki: ${result.steps} (${stepsDiff > 0 ? '+' + stepsDiff : stepsDiff === 0 ? 'najlepsze' : stepsDiff})\\n`;
		tooltip += `• Czas: ${result.time}ms (${timeDiff > 0 ? '+' + timeDiff : timeDiff === 0 ? 'najszybsze' : timeDiff}ms)\\n`;
		tooltip += `• Ścieżka: ${result.pathLength.toFixed(2)} (${pathDiff > 0 ? '+' + pathDiff.toFixed(2) : pathDiff === 0 ? 'najkrótsza' : pathDiff.toFixed(2)})\\n\\n`;
		
		tooltip += `SKŁADNIKI OCENY:\\n`;
		tooltip += `• Efektywność algorytmu: ${(scoredResult.stepsScore * 100).toFixed(1)}% (waga 40%)\\n`;
		
		if (result.time === 0 || bestTime === 0) {
			tooltip += `• Szybkość wykonania: zbyt szybkie do zmierzenia (<1ms) (waga 20%)\\n`;
		} else {
			tooltip += `• Szybkość wykonania: ${(scoredResult.timeScore * 100).toFixed(1)}% (waga 20%)\\n`;
		}
		
		tooltip += `• Długość ścieżki: ${(scoredResult.pathScore * 100).toFixed(1)}% (waga 40%)\\n\\n`;
		
		
		return tooltip;
	}

	displaySummary(scoredResults, bestSteps, bestTime, bestPath) {
		const summaryDiv = document.getElementById('best-performance');
		
		if (scoredResults.length === 0) {
			summaryDiv.innerHTML = '<p>Żadna heurystyka nie znalazła ścieżki.</p>';
			return;
		}

		const bestOverall = scoredResults[0];
		const bestStepsHeuristics = scoredResults.filter(r => r.steps === bestSteps);
		const bestTimeHeuristics = scoredResults.filter(r => r.time === bestTime);
		const bestPathHeuristics = scoredResults.filter(r => Math.abs(r.pathLength - bestPath) < 0.01);

		let summaryHTML = '<div class="summary-header"><br><h4>RANKING HEURYSTYK</h4><br></div>';
		
		summaryHTML += '<div class="ranking-list">';
		scoredResults.slice(0, 3).forEach((result, index) => {
			const scorePercent = (result.overallScore * 100).toFixed(1);
			summaryHTML += `<div class="ranking-item">`;
			summaryHTML += `<strong>${result.name}</strong> - ${scorePercent}% `;
			summaryHTML += `<small>(kroki: ${result.steps}, czas: ${result.time}ms, ścieżka: ${result.pathLength.toFixed(2)})</small>`;
			summaryHTML += `</div>`;
		});
		summaryHTML += '</div>';
		
		summaryHTML += '<div class="detailed-metrics">';
		summaryHTML += '<div class="best-metric">';
		summaryHTML += `<strong>Najefektywniejsze (${bestSteps} kroków):</strong> `;
		summaryHTML += bestStepsHeuristics.map(h => h.name).join(', ');
		summaryHTML += '</div>';
		
		summaryHTML += '<div class="best-metric">';
		if (bestTime === 0) {
			summaryHTML += `<strong>Najszybsze (<1ms):</strong> `;
		} else {
			summaryHTML += `<strong>Najszybsze (${bestTime}ms):</strong> `;
		}
		summaryHTML += bestTimeHeuristics.map(h => h.name).join(', ');
		summaryHTML += '</div>';
		
		summaryHTML += '<div class="best-metric">';
		summaryHTML += `<strong>Najkrótsza ścieżka (${bestPath.toFixed(2)}):</strong> `;
		summaryHTML += bestPathHeuristics.map(h => h.name).join(', ');
		summaryHTML += '</div>';
		summaryHTML += '</div>';

		summaryHTML += '<div class="recommendation">';
		summaryHTML += `<h5>REKOMENDACJA:</h5>`;
		summaryHTML += `Dla najlepszego ogólnego wyniku wybierz <strong>${bestOverall.name}</strong> `;
		summaryHTML += `(${(bestOverall.overallScore * 100).toFixed(1)}% skuteczności). `;
		
		if (bestOverall.steps === bestSteps && bestOverall.time === bestTime) {
			summaryHTML += `Ta heurystyka dominuje w efektywności wykonania!`;
		} else if (Math.abs(bestOverall.pathLength - bestPath) < 0.01) {
			summaryHTML += `Ta heurystyka znajduje najkrótsze ścieżki!`;
		} else {
			summaryHTML += `Ta heurystyka oferuje najlepszy kompromis między szybkością a jakością.`;
		}
		summaryHTML += '</div>';

		summaryDiv.innerHTML = summaryHTML;
	}


    getHeuristicName(type) {
        const names = {
            'manhattan': 'Manhattan',
            'euclidean': 'Euklidesowa',
            'chebyshev': 'Czebyszew',
            'octile': 'Octile'
        };
        return names[type] || type;
    }
}

window.heuristicComparator = new HeuristicComparator();