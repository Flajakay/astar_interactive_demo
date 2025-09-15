function manhattanDistance(row1, col1, row2, col2) {
    return Math.abs(row1 - row2) + Math.abs(col1 - col2);
}

function euclideanDistance(row1, col1, row2, col2) {
    return Math.sqrt(Math.pow(row1 - row2, 2) + Math.pow(col1 - col2, 2));
}

function chebyshevDistance(row1, col1, row2, col2) {
    return Math.max(Math.abs(row1 - row2), Math.abs(col1 - col2));
}

function octileDistance(row1, col1, row2, col2) {
    const dx = Math.abs(row1 - row2);
    const dy = Math.abs(col1 - col2);
    return dx + dy + (Math.sqrt(2) - 2) * Math.min(dx, dy);
}

function getHeuristicFunction(type, useTieBreaking = true) {
    const baseFunction = getBasicHeuristicFunction(type);
    
    if (!useTieBreaking) {
        return baseFunction;
    }
    
    return function(row1, col1, row2, col2) {
        const base = baseFunction(row1, col1, row2, col2);
        return base + getTieBreaker(row1, col1, row2, col2);
    };
}

function getBasicHeuristicFunction(type) {
    switch (type) {
        case 'manhattan':
            return manhattanDistance;
        case 'euclidean':
            return euclideanDistance;
        case 'chebyshev':
            return chebyshevDistance;
        case 'octile':
            return octileDistance;
        default:
            return manhattanDistance;
    }
}

function getHeuristicDescription(type) {
    switch (type) {
        case 'manhattan':
            return 'Odległość Manhattan (L1): Tylko ruchy w pionie i poziomie. Zakłada ruch 4-kierunkowy bez przekątnych. Oblicza |x1-x2| + |y1-y2|.';
        case 'euclidean':
            return 'Odległość Euklidesowa (L2): "Odległość w linii prostej". Ruch po przekątnej kosztuje √2. Oblicza √[(x1-x2)² + (y1-y2)²].';
        case 'chebyshev':
            return 'Odległość Czebyszewa (L∞): Ruchy po przekątnej kosztują tyle samo co ortogonalne (koszt=1). Oblicza max(|x1-x2|, |y1-y2|).';
        case 'octile':
            return 'Odległość Octile: Optymalna dla siatki z ruchem 8-kierunkowym gdzie przekątne kosztują √2, a ortogonalne 1. Oblicza dx + dy + (√2 - 2) × min(dx, dy), gdzie dx = |x1-x2|, dy = |y1-y2|.';
        default:
            return '';
    }
}

window.Heuristics = {
    manhattan: manhattanDistance,
    euclidean: euclideanDistance,
    chebyshev: chebyshevDistance,
    octile: octileDistance,
    getFunction: getHeuristicFunction,
    getDescription: getHeuristicDescription
};