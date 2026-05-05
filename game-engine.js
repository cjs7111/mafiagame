// 게임 엔진
let gameInterval = null;
let saveInterval = null;

function initGame() {
    loadGame();
    
    // 오프라인 보상 체크
    const offlineReward = calculateOfflineReward();
    if (offlineReward && offlineReward.reward > 0) {
        showOfflineRewardPopup(offlineReward);
        GameState.gold += offlineReward.reward;
    }
    
    updateAllUI();
    startGameLoop();
    startAutoSave();
}

function startGameLoop() {
    if (gameInterval) clearInterval(gameInterval);
    gameInterval = setInterval(() => {
        const income = calculateIncomePerSecond();
        GameState.gold += income;
        GameState.level = Math.floor(Math.sqrt(GameState.gold / 100)) + 1;
        updateAllUI();
    }, 1000);
}

function startAutoSave() {
    if (saveInterval) clearInterval(saveInterval);
    saveInterval = setInterval(() => {
        saveGame();
    }, 10000); // 10초마다 자동 저장
}

function updateAllUI() {
    document.getElementById('goldDisplay').textContent = formatNumber(GameState.gold);
    document.getElementById('gemDisplay').textContent = GameState.gems;
    document.getElementById('levelBadge').textContent = `🏭 Lv.${GameState.level}`;
    document.getElementById('incomeDisplay').textContent = `💰 +${calculateIncomePerSecond()}/초`;
    
    // 업그레이드 비용 업데이트
    document.getElementById('speedCost').textContent = `💰 ${formatNumber(getUpgradeCost('speed'))}`;
    document.getElementById('capacityCost').textContent = `💰 ${formatNumber(getUpgradeCost('capacity'))}`;
    document.getElementById('qualityCost').textContent = `💰 ${formatNumber(getUpgradeCost('quality'))}`;
    document.getElementById('employeeCost').textContent = `💎 ${getEmployeeCost()}`;
    
    // 직원 수에 따른 공장 아이콘 변경
    const factoryIcon = document.getElementById('factoryIcon');
    if (GameState.employees >= 5) {
        factoryIcon.textContent = '🏭✨';
    } else if (GameState.employees >= 3) {
        factoryIcon.textContent = '🏭';
    }
    
    updateShareBonusUI();
}

function buyUpgrade(type) {
    const cost = getUpgradeCost(type);
    if (GameState.gold >= cost) {
        GameState.gold -= cost;
        GameState.upgrades[type]++;
        updateAllUI();
        showFloatingText(`✅ ${type} 업그레이드!`, '#4caf50');
        playSound('upgrade');
    } else {
        showFloatingText('❌ 재화가 부족합니다', '#e94560');
        shakeElement(document.getElementById('goldDisplay').parentElement);
    }
}

function hireEmployee() {
    const cost = getEmployeeCost();
    if (GameState.gems >= cost) {
        GameState.gems -= cost;
        GameState.employees++;
        updateAllUI();
        showFloatingText(`🐱 직원 고용 완료! (총 ${GameState.employees}명)`, '#4caf50');
        playSound('hire');
    } else {
        showFloatingText('💎 보석이 부족합니다', '#e94560');
    }
}

function shareFactory() {
    const shareUrl = window.location.href + '?ref=' + generateShareCode();
    
    // 클립보드에 복사
    if (navigator.clipboard) {
        navigator.clipboard.writeText(shareUrl).then(() => {
            activateShareBonus();
            showFloatingText('🔗 링크 복사 완료! 30분간 생산 2배!', '#f0c040');
        });
    } else {
        // 폴백: 프롬프트로 보여주기
        prompt('공유 링크를 복사하세요:', shareUrl);
        activateShareBonus();
    }
}

function activateShareBonus() {
    GameState.shareBonusActive = true;
    GameState.shareBonusEndTime = Date.now() + (30 * 60 * 1000); // 30분
    updateShareBonusUI();
    saveGame();
}

function updateShareBonusUI() {
    const banner = document.querySelector('.share-banner');
    if (GameState.shareBonusActive && Date.now() < GameState.shareBonusEndTime) {
        const remaining = Math.floor((GameState.shareBonusEndTime - Date.now()) / 60000);
        banner.innerHTML = `<span>⚡ 생산 2배 활성화! (${remaining}분 남음)</span><span style="font-size:1.2em;">🎉</span>`;
        banner.style.background = 'linear-gradient(135deg, #4caf50, #66bb6a)';
    } else {
        GameState.shareBonusActive = false;
        banner.innerHTML = '<span>🔗 공장 링크 공유하고 생산 속도 2배 받기!</span><span style="font-size:1.2em;">➡️</span>';
        banner.style.background = 'linear-gradient(135deg, var(--mafia-red), #ff6b81)';
    }
}

function createGameRoom() {
    const roomCode = generateRoomCode();
    window.location.href = `mafia-game.html?room=${roomCode}&host=true`;
}

function joinRandomGame() {
    window.location.href = 'mafia-game.html?join=random';
}

function openTutorial() {
    window.location.href = 'tutorial.html';
}

// 유틸리티 함수들
function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return Math.floor(num).toString();
}

function generateShareCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function generateRoomCode() {
    return Math.random().toString(36).substring(2, 6).toUpperCase();
}

function showOfflineRewardPopup(reward) {
    const popup = document.createElement('div');
    popup.style.cssText = `
        position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
        background: var(--card-bg); padding: 24px; border-radius: 20px;
        z-index: 1000; text-align: center; border: 2px solid var(--gold);
        animation: popIn 0.3s ease-out;
    `;
    popup.innerHTML = `
        <h3>🏭 자리를 비운 동안...</h3>
        <p>${Math.floor(reward.seconds / 60)}분 동안</p>
        <h2 style="color:var(--gold);">💰 ${formatNumber(reward.reward)}</h2>
        <p>를 벌었습니다!</p>
        <button class="btn btn-gold" onclick="this.parentElement.remove()">획득!</button>
    `;
    document.body.appendChild(popup);
    setTimeout(() => popup.remove(), 5000);
}

function showFloatingText(text, color) {
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = `
        position: fixed; top: 20%; left: 50%; transform: translateX(-50%);
        color: ${color}; font-weight: 700; font-size: 1.1em;
        z-index: 999; pointer-events: none;
        animation: floatUp 1.5s ease-out forwards;
        text-shadow: 0 2px 8px rgba(0,0,0,0.5);
    `;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1500);
}

function shakeElement(el) {
    el.style.animation = 'shake 0.3s ease-in-out';
    setTimeout(() => el.style.animation = '', 300);
}

function playSound(type) {
    // 사운드 효과 (구현 시 추가)
    console.log(`🔊 Sound: ${type}`);
}

// CSS 애니메이션 추가
const style = document.createElement('style');
style.textContent = `
    @keyframes popIn {
        0% { transform: translate(-50%, -50%) scale(0.8); opacity: 0; }
        100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
    }
    @keyframes floatUp {
        0% { transform: translateX(-50%) translateY(0); opacity: 1; }
        100% { transform: translateX(-50%) translateY(-60px); opacity: 0; }
    }
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-8px); }
        75% { transform: translateX(8px); }
    }
`;
document.head.appendChild(style);

function switchTab(tab) {
    // 탭 전환 기능 (필요시 구현)
    console.log('탭 전환:', tab);
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => item.classList.remove('active'));
    event.target.closest('.nav-item').classList.add('active');
}