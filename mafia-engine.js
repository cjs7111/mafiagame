// 마피아 게임 엔진
const MafiaGame = {
    roomCode: '',
    players: [],
    myPlayerId: null,
    myRole: null, // 'citizen', 'mafia', 'guard'
    phase: 'day', // 'day', 'vote', 'night', 'result'
    round: 1,
    timeLeft: 90,
    votes: {},
    deadPlayers: [],
    messages: []
};

const ROLES = {
    citizen: { name: '공장장 팀', emoji: '👷', team: 'citizen' },
    mafia: { name: '산업 스파이', emoji: '🕵️', team: 'mafia' },
    guard: { name: '경비원', emoji: '💂', team: 'citizen' }
};

const MOCK_PLAYERS = [
    { id: 1, name: '고양이사장', emoji: '🐱' },
    { id: 2, name: '빵공장주인', emoji: '🍞' },
    { id: 3, name: '기계정비사', emoji: '🔧' },
    { id: 4, name: '품질관리자', emoji: '✅' },
    { id: 5, name: '물류담당', emoji: '📦' },
    { id: 6, name: '신입사원', emoji: '🐣' },
];

const MEME_IMAGES = [
    '🤔', '😱', '😂', '🔍', '💡', '🚨', '👀', '📢', '🎯', '💣',
    '❌', '⭕', '🤝', '🗣️', '📋', '⏰', '🔥', '💀', '👻', '🎪'
];

function initMafiaGame(roomCode, isHost) {
    MafiaGame.roomCode = roomCode;
    MafiaGame.players = [...MOCK_PLAYERS];
    MafiaGame.myPlayerId = isHost ? 1 : Math.floor(Math.random() * 6) + 1;
    
    // 역할 할당 (간단한 로직)
    assignRoles();
    
    document.getElementById('myRole').textContent = 
        `${ROLES[MafiaGame.myRole].emoji} ${ROLES[MafiaGame.myRole].name}`;
    
    renderPlayerList();
    startPhaseTimer();
    
    // 테스트용 시스템 메시지
    setTimeout(() => {
        addSystemMessage('💡 힌트: 채팅으로 서로의 의견을 나누고 스파이를 찾아내세요!');
    }, 2000);
}

function assignRoles() {
    const playerCount = MafiaGame.players.length;
    if (playerCount >= 6) {
        // 6인: 시민4, 마피아1, 경비1
        const roles = ['citizen', 'citizen', 'citizen', 'citizen', 'mafia', 'guard'];
        const shuffled = roles.sort(() => Math.random() - 0.5);
        const myIndex = MafiaGame.players.findIndex(p => p.id === MafiaGame.myPlayerId);
        MafiaGame.myRole = shuffled[myIndex];
    } else {
        MafiaGame.myRole = Math.random() < 0.3 ? 'mafia' : 'citizen';
    }
}

function renderPlayerList() {
    const container = document.getElementById('playerList');
    container.innerHTML = MafiaGame.players.map(player => {
        const isDead = MafiaGame.deadPlayers.includes(player.id);
        const hasVoted = MafiaGame.votes[player.id] !== undefined;
        return `
            <div class="player-card ${isDead ? 'dead' : ''} ${hasVoted ? 'voted' : ''}" 
                 onclick="voteForPlayer(${player.id})">
                <span class="player-emoji">${player.emoji}</span>
                <span class="player-name">${player.name}</span>
                <span class="player-number">#${player.id}</span>
            </div>
        `;
    }).join('');
}

function startPhaseTimer() {
    const timerEl = document.getElementById('gameTimer');
    const phaseEl = document.getElementById('phaseIndicator');
    
    const phaseDurations = {
        day: 90,
        vote: 30,
        night: 15
    };
    
    MafiaGame.timeLeft = phaseDurations[MafiaGame.phase] || 90;
    
    const updateTimer = () => {
        if (MafiaGame.phase === 'result') return;
        
        const minutes = Math.floor(MafiaGame.timeLeft / 60);
        const seconds = MafiaGame.timeLeft % 60;
        timerEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        if (MafiaGame.timeLeft <= 10) {
            timerEl.style.color = 'var(--mafia-red)';
        } else {
            timerEl.style.color = 'var(--gold)';
        }
        
        if (MafiaGame.timeLeft <= 0) {
            advancePhase();
        }
        
        MafiaGame.timeLeft--;
    };
    
    // 페이즈 표시 업데이트
    switch (MafiaGame.phase) {
        case 'day':
            phaseEl.className = 'phase-indicator phase-day';
            phaseEl.textContent = '☀️ 낮 (토론)';
            break;
        case 'vote':
            phaseEl.className = 'phase-indicator phase-vote';
            phaseEl.textContent = '🗳️ 투표 중!';
            showVotePopup();
            break;
        case 'night':
            phaseEl.className = 'phase-indicator phase-night';
            phaseEl.textContent = '🌙 밤 (스파이 활동)';
            break;
    }
    
    if (MafiaGame.phase !== 'result') {
        setInterval(updateTimer, 1000);
    }
}

function advancePhase() {
    switch (MafiaGame.phase) {
        case 'day':
            MafiaGame.phase = 'vote';
            startPhaseTimer();
            addSystemMessage('🗳️ 투표 시간! 의심가는 사람을 지목하세요.');
            break;
        case 'vote':
            processVotes();
            MafiaGame.phase = 'night';
            startPhaseTimer();
            break;
        case 'night':
            // 마피아 활동 처리
            if (MafiaGame.myRole === 'mafia') {
                addSystemMessage('🌙 스파이 활동 시간...');
            }
            showGameResult();
            MafiaGame.phase = 'result';
            break;
    }
}

function sendMessage() {
    const input = document.getElementById('chatInput');
    const text = input.value.trim();
    if (!text) return;
    
    addChatMessage(MafiaGame.myPlayerId, text);
    input.value = '';
    
    // 봇 응답 시뮬레이션
    if (Math.random() < 0.3) {
        setTimeout(() => {
            const botPlayer = MafiaGame.players.find(p => p.id !== MafiaGame.myPlayerId && !MafiaGame.deadPlayers.includes(p.id));
            if (botPlayer) {
                const botMessages = [
                    '저는 아무것도 못 봤어요...',
                    '누군가 수상한 움직임을 봤습니다!',
                    '저는 공장만 열심히 돌렸을 뿐입니다',
                    '증거를 제시해주세요',
                    '🤔',
                    '경비원님 관찰 결과 공유해주세요!'
                ];
                addChatMessage(botPlayer.id, botMessages[Math.floor(Math.random() * botMessages.length)]);
            }
        }, 1000 + Math.random() * 2000);
    }
}

function addChatMessage(playerId, text) {
    const player = MafiaGame.players.find(p => p.id === playerId);
    if (!player) return;
    
    MafiaGame.messages.push({ playerId, text, time: Date.now() });
    
    const container = document.getElementById('chatMessages');
    const msgDiv = document.createElement('div');
    msgDiv.className = 'chat-message';
    msgDiv.innerHTML = `
        <span class="message-avatar">${player.emoji}</span>
        <div class="message-content">
            <div class="message-sender">${player.name} #${player.id}</div>
            <div>${text}</div>
        </div>
    `;
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
}

function addSystemMessage(text) {
    const container = document.getElementById('chatMessages');
    const msgDiv = document.createElement('div');
    msgDiv.className = 'message-system';
    msgDiv.textContent = text;
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
}

function voteForPlayer(playerId) {
    if (MafiaGame.phase !== 'vote') {
        addSystemMessage('⏰ 지금은 투표 시간이 아닙니다.');
        return;
    }
    if (playerId === MafiaGame.myPlayerId) {
        addSystemMessage('❌ 자신에게 투표할 수 없습니다.');
        return;
    }
    
    MafiaGame.votes[MafiaGame.myPlayerId] = playerId;
    addSystemMessage(`🗳️ ${MafiaGame.players.find(p => p.id === MafiaGame.myPlayerId)?.name}님이 #${playerId}에게 투표했습니다.`);
    renderPlayerList();
    
    // 봇 자동 투표
    setTimeout(() => {
        MafiaGame.players.forEach(player => {
            if (player.id !== MafiaGame.myPlayerId && !MafiaGame.deadPlayers.includes(player.id)) {
                if (!MafiaGame.votes[player.id]) {
                    const voteTarget = MafiaGame.players.find(p => 
                        p.id !== player.id && !MafiaGame.deadPlayers.includes(p.id) && 
                        Math.random() < 0.5
                    );
                    if (voteTarget) {
                        MafiaGame.votes[player.id] = voteTarget.id;
                    }
                }
            }
        });
        renderPlayerList();
    }, 2000);
}

function showVotePopup() {
    // 투표 UI 표시
    addSystemMessage('👇 아래 플레이어 카드를 클릭하여 투표하세요!');
}

function processVotes() {
    const voteCount = {};
    Object.values(MafiaGame.votes).forEach(targetId => {
        voteCount[targetId] = (voteCount[targetId] || 0) + 1;
    });
    
    let maxVotes = 0;
    let eliminatedId = null;
    Object.entries(voteCount).forEach(([id, count]) => {
        if (count > maxVotes) {
            maxVotes = count;
            eliminatedId = parseInt(id);
        }
    });
    
    if (eliminatedId) {
        MafiaGame.deadPlayers.push(eliminatedId);
        const player = MafiaGame.players.find(p => p.id === eliminatedId);
        addSystemMessage(`🚨 ${player?.name}님이 퇴출되었습니다!`);
        renderPlayerList();
    }
}

function showGameResult() {
    const aliveMafia = MafiaGame.players.some(p => 
        !MafiaGame.deadPlayers.includes(p.id) && p.id % 2 === 0 // 간단한 마피아 판별
    );
    const citizenWin = MafiaGame.deadPlayers.length > 0 && !aliveMafia;
    const isMafiaWin = MafiaGame.myRole === 'mafia' && aliveMafia;
    const isWin = (MafiaGame.myRole === 'citizen' || MafiaGame.myRole === 'guard') ? citizenWin : isMafiaWin;
    
    const overlay = document.createElement('div');
    overlay.className = 'result-overlay';
    overlay.innerHTML = `
        <div class="result-card">
            <h2>${isWin ? '🎉 승리!' : '💀 패배...'}</h2>
            <div class="role-reveal">
                <p>당신의 역할: ${ROLES[MafiaGame.myRole].emoji} ${ROLES[MafiaGame.myRole].name}</p>
                <p>${isWin ? '공장을 지켜냈습니다!' : '스파이에게 당했습니다...'}</p>
            </div>
            <p style="color:var(--gold);">보상: 💎 3개 획득!</p>
            <button class="btn btn-primary" onclick="location.href='index.html'" style="margin-top:16px; padding:12px 30px; border-radius:25px; border:none; background:var(--mafia-red); color:white; font-weight:700; cursor:pointer;">
                공장으로 돌아가기
            </button>
        </div>
    `;
    document.body.appendChild(overlay);
    
    // 보상 지급
    if (isWin) {
        const state = JSON.parse(localStorage.getItem('mafiaFactoryState') || '{}');
        state.gems = (state.gems || 0) + 3;
        localStorage.setItem('mafiaFactoryState', JSON.stringify(state));
    }
}

function openMemePicker() {
    const meme = MEME_IMAGES[Math.floor(Math.random() * MEME_IMAGES.length)];
    document.getElementById('chatInput').value += ' ' + meme;
    document.getElementById('chatInput').focus();
}

function generateRoomCode() {
    return Math.random().toString(36).substring(2, 6).toUpperCase();
}