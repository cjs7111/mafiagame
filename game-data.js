// 게임 데이터 및 상태 관리
const GameState = {
    gold: 0,
    gems: 10,
    level: 1,
    incomePerSecond: 1,
    upgrades: {
        speed: 0,      // 생산 속도 레벨
        capacity: 0,   // 저장 용량 레벨
        quality: 0     // 제품 품질 레벨
    },
    employees: 0,
    factorySkin: 'default',
    shareBonusActive: false,
    shareBonusEndTime: null,
    lastSaved: Date.now()
};

// 업그레이드 비용 계산
function getUpgradeCost(type) {
    const baseCosts = {
        speed: 50,
        capacity: 100,
        quality: 200
    };
    const level = GameState.upgrades[type];
    return Math.floor(baseCosts[type] * Math.pow(1.5, level));
}

// 직원 고용 비용
function getEmployeeCost() {
    return 5 + Math.floor(GameState.employees * 2);
}

// 초당 수입 계산
function calculateIncomePerSecond() {
    let baseIncome = 1;
    baseIncome += GameState.upgrades.speed * 2;
    baseIncome += GameState.upgrades.quality * 1.5;
    baseIncome += GameState.employees * 3;
    
    // 공유 보너스
    if (GameState.shareBonusActive && Date.now() < GameState.shareBonusEndTime) {
        baseIncome *= 2;
    }
    
    return baseIncome;
}

// 로컬 스토리지 저장
function saveGame() {
    GameState.lastSaved = Date.now();
    localStorage.setItem('mafiaFactoryState', JSON.stringify(GameState));
}

// 로컬 스토리지 로드
function loadGame() {
    const saved = localStorage.getItem('mafiaFactoryState');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            Object.assign(GameState, parsed);
        } catch (e) {
            console.error('저장 데이터 로드 실패:', e);
        }
    }
}

// 오프라인 보상 계산
function calculateOfflineReward() {
    const now = Date.now();
    const elapsedSeconds = Math.floor((now - GameState.lastSaved) / 1000);
    if (elapsedSeconds > 0 && elapsedSeconds < 86400) { // 최대 24시간
        const reward = Math.floor(elapsedSeconds * calculateIncomePerSecond() * 0.5); // 오프라인은 50% 효율
        return { seconds: elapsedSeconds, reward: reward };
    }
    return null;
}

// 방 개수 업데이트 (임시 데이터)
function updateRoomCount() {
    const roomCountEl = document.getElementById('roomCount');
    if (roomCountEl) {
        // 실제로는 서버에서 가져와야 함
        const mockCount = Math.floor(Math.random() * 5) + 2;
        roomCountEl.textContent = mockCount;
    }
}