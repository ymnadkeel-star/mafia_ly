// =====================================
// المتغيرات الأساسية
// =====================================

let players = [];
let assignedRoles = [];

let currentIndex = 0;
let roleRevealed = false;

let eliminatedPlayers = [];

let mafiaTargetIndex = null;
let doctorProtectedIndex = null;
let nightVictimIndex = null;

let hostStepIndex = 0;
let hostRound = 1;

let votes = {};
let votersList = [];
let currentVotingIndex = 0;

let tiedPlayers = [];
let isRunoffVoting = false;

let pendingEliminationIndex = null;
let lastEliminatedIndex = null;


// =====================================
// خطوات الليل
// =====================================

const hostSteps = [
    {
        phase: "الليل 🌙",
        title: "كلكم غمضو عيونكم.",
        text: "كلكم ارقدوا وغمضوا عيونكم، ومحدش يفتح عيونه."
    },
    {
        phase: "الليل 🌙",
        title: "قوات حفتر، حلو عيونكم.",
        text: "قوات حفتر، حلو عيونكم وتعرفوا على بعضكم."
    },
    {
        phase: "الليل 🌙",
        title: "قوات حفتر تختار الشخص يلي بتصفيه",
        text: "اختاروا الشخص يلي تبو تصفوه وسجلي اسمه."
    },
    {
        phase: "الليل 🌙",
        title: "قوات حفتر تمرقد",
        text: "قوات حفتر، تمرقدو وغمضوا عيونكم."
    },
    {
        phase: "الليل 🌙",
        title: "دكتور العازة، حل عيونك.",
        text: "يا دكتور، حل عيونك واختار الشخص يلي تبي تعالجه."
    },
    {
        phase: "الليل 🌙",
        title: "دكتور العازة، تمرقد.",
        text: "يا دكتور، تمرقد وغمض عيونك."
    },
    {
        phase: "الليل 🌙",
        title: "النائب العام، حل عيونك.",
        text: "يا نائب، حل عيونك واختار واحد باش تعرف ملفه."
    },
    {
        phase: "الليل 🌙",
        title: "النائب العام، ارقد.",
        text: "يا نائب، ارقد وغمض عيونك."
    },
    {
        phase: "تم الليل 🌅",
        title: "يا جماعة، حلو عيونكم.",
        text: "يا جماعة، حلو عيونكم. تم الليل."
    }
];


// =====================================
// التنقل بين الصفحات
// =====================================

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.getElementById(pageId).classList.add("active");
}


// =====================================
// إعداد اللاعبين
// =====================================

function createPlayerInputs() {
    const count = Number(document.getElementById("playerCount").value);
    const form = document.getElementById("playersForm");

    if (!Number.isInteger(count) || count < 4 || count > 30) {
        alert("لازم تدخلوا عدد بين 4 و30 نفر.");
        return;
    }

    form.innerHTML = "";

    for (let i = 0; i < count; i++) {
        form.innerHTML += `
            <div class="player-input">
                <label>اسم اللاعب ${i + 1}</label>
                <input type="text" class="player-name"
                       placeholder="اكتبي اسم اللاعب ${i + 1}">
            </div>
        `;
    }

    document.getElementById("savePlayersBtn").classList.remove("hidden");
    document.getElementById("rolesSetup").classList.add("hidden");
    document.getElementById("playersSummary").classList.add("hidden");
}


function savePlayers() {
    const inputs = document.querySelectorAll(".player-name");
    const names = [];

    for (const input of inputs) {
        const name = input.value.trim();

        if (name === "") {
            alert("دخلو أساميكم كلكم.");
            return;
        }

        if (names.some(existing => existing.toLowerCase() === name.toLowerCase())) {
            alert("الاسم هذا مكرر: " + name);
            return;
        }

        names.push(name);
    }

    players = names;
    eliminatedPlayers = [];

    document.getElementById("playersSummary").textContent =
        `تمام، سجلنا أسامي ${players.length} نفار.`;

    document.getElementById("playersSummary").classList.remove("hidden");

    const mafia = Math.max(1, Math.floor(players.length / 4));
    const doctor = 1;
    const investigator = 1;
    const citizen = players.length - mafia - doctor - investigator;

    document.getElementById("mafiaCount").value = mafia;
    document.getElementById("doctorCount").value = doctor;
    document.getElementById("investigatorCount").value = investigator;
    document.getElementById("citizenCount").value = Math.max(0, citizen);

    document.getElementById("rolesSetup").classList.remove("hidden");
}


// =====================================
// خلط الأدوار عشوائياً
// =====================================

function shuffleArray(array) {
    const shuffled = [...array];

    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled;
}


// =====================================
// تأكيد الأدوار
// =====================================

function confirmRoles() {
    const mafia = Number(document.getElementById("mafiaCount").value);
    const doctor = Number(document.getElementById("doctorCount").value);
    const investigator = Number(document.getElementById("investigatorCount").value);
    const citizen = Number(document.getElementById("citizenCount").value);

    const total = mafia + doctor + investigator + citizen;
    const message = document.getElementById("roleMessage");

    if (
        !Number.isInteger(mafia) ||
        !Number.isInteger(doctor) ||
        !Number.isInteger(investigator) ||
        !Number.isInteger(citizen) ||
        mafia < 1 || doctor < 0 || investigator < 0 || citizen < 0
    ) {
        message.textContent = "تأكدي إن أعداد الأدوار صحيحة.";
        return;
    }

    if (total !== players.length) {
        message.textContent =
            `مجموع الأدوار ${total}، وعدد النفار ${players.length}. لازم يكونوا قد بعض.`;
        return;
    }

    if (mafia >= players.length) {
        message.textContent = "لازم يكون فيه نفر واحد على الأقل مش من تبع حفتر.";
        return;
    }

    assignedRoles = [];

    for (let i = 0; i < mafia; i++) assignedRoles.push("تبع حفتر");
    for (let i = 0; i < doctor; i++) assignedRoles.push("دكتور العازة");
    for (let i = 0; i < investigator; i++) assignedRoles.push("النائب العام");
    for (let i = 0; i < citizen; i++) assignedRoles.push("تبع بركان الغضب");

    // خلط الأدوار حتى لا تظهر بالترتيب
    assignedRoles = shuffleArray(assignedRoles);

    currentIndex = 0;
    roleRevealed = false;

    message.textContent = "";

    startDistribution();
}


// =====================================
// توزيع الأدوار والبطاقات
// =====================================

function startDistribution() {
    showPage("distributionPage");
    displayCurrentPlayer();
}


function displayCurrentPlayer() {
    document.getElementById("currentPlayerName").textContent =
        players[currentIndex];

    document.getElementById("currentRole").textContent = "؟";

    document.getElementById("distributionCounter").textContent =
        `النفر ${currentIndex + 1} من ${players.length}`;

    // إعادة البطاقة إلى وجهها الأمامي
    document.getElementById("cardInner").classList.remove("flipped");

    document.getElementById("nextPlayerButton").classList.add("hidden");
    document.getElementById("finishDistributionButton").classList.add("hidden");

    roleRevealed = false;
}


function revealRole() {
    if (roleRevealed) return;

    const card = document.getElementById("cardInner");

    document.getElementById("currentRole").textContent =
        assignedRoles[currentIndex];

    // قلب البطاقة
    card.classList.add("flipped");

    roleRevealed = true;

    if (currentIndex === players.length - 1) {
        document.getElementById("finishDistributionButton")
            .classList.remove("hidden");
    } else {
        document.getElementById("nextPlayerButton")
            .classList.remove("hidden");
    }
}


function nextPlayer() {
    if (!roleRevealed) {
        alert("رص عالبطاقة الأول باش تكشف دورك.");
        return;
    }

    currentIndex++;
    displayCurrentPlayer();
}


function finishDistribution() {
    startHostGame();
    showPage("hostPage");
}


// =====================================
// بدء اللعبة ولوحة الحاكم
// =====================================

function startHostGame() {
    hostRound = 1;
    hostStepIndex = 0;

    eliminatedPlayers = [];

    mafiaTargetIndex = null;
    doctorProtectedIndex = null;
    nightVictimIndex = null;

    votes = {};
    tiedPlayers = [];
    isRunoffVoting = false;

    document.getElementById("newRoundButton").classList.add("hidden");
    document.getElementById("gameOverPanel").classList.add("hidden");

    displayHostStep();
}


function displayHostStep() {
    const step = hostSteps[hostStepIndex];

    document.getElementById("hostRound").textContent = hostRound;
    document.getElementById("hostPhase").textContent = step.phase;
    document.getElementById("hostStepNumber").textContent =
        hostStepIndex + 1;

    document.getElementById("hostInstructionTitle").textContent = step.title;
    document.getElementById("hostInstructionText").textContent = step.text;

    hideAllHostActions();

    document.getElementById("hostNavigation").classList.remove("hidden");
    document.getElementById("hostPreviousButton").disabled =
        hostStepIndex === 0;

    document.getElementById("hostNextButton").textContent =
        hostStepIndex === hostSteps.length - 1 ? "اعرضوا شن صار في الليل" : "اللي بعده";

    if (hostStepIndex === 2) {
        fillMafiaPlayers();
        document.getElementById("mafiaLookup").classList.remove("hidden");
    }

    if (hostStepIndex === 4) {
        if (getPlayersWithRole("دكتور العازة").length > 0) {
            fillDoctorPlayers();
            document.getElementById("doctorLookup").classList.remove("hidden");
        } else {
            document.getElementById("hostInstructionText").textContent =
                "ما فيش دكتور العازة في اللعبة. كملوا للخطوة اللي بعدها.";
        }
    }

    if (hostStepIndex === 6) {
        if (getPlayersWithRole("النائب العام").length > 0) {
            fillInvestigatorPlayers();
            document.getElementById("investigatorLookup").classList.remove("hidden");
        } else {
            document.getElementById("hostInstructionText").textContent =
                "ما فيش نائب عام في اللعبة. كملوا للخطوة اللي بعدها.";
        }
    }
}


function hideAllHostActions() {
    const ids = [
        "mafiaLookup",
        "doctorLookup",
        "investigatorLookup",
        "nightResultPanel",
        "votingPanel",
        "dayResultPanel",
        "gameOverPanel"
    ];

    ids.forEach(id => {
        document.getElementById(id).classList.add("hidden");
    });
}


// =====================================
// بيانات اللاعبين
// =====================================

function isAlive(index) {
    return !eliminatedPlayers.includes(index);
}


function getAlivePlayers() {
    return players
        .map((name, index) => ({ name, index }))
        .filter(player => isAlive(player.index));
}


function getPlayersWithRole(role) {
    return players
        .map((name, index) => ({ name, index }))
        .filter(player =>
            isAlive(player.index) && assignedRoles[player.index] === role
        );
}


function fillSelect(selectId, list, placeholder) {
    const select = document.getElementById(selectId);

    select.innerHTML = `<option value="">${placeholder}</option>`;

    list.forEach(player => {
        const option = document.createElement("option");
        option.value = player.index;
        option.textContent = player.name;
        select.appendChild(option);
    });
}


// =====================================
// المافيا
// =====================================

function fillMafiaPlayers() {
    const possibleTargets = getAlivePlayers().filter(player =>
        assignedRoles[player.index] !== "تبع حفتر"
    );

    fillSelect("mafiaTarget", possibleTargets, "اختار الشخص يلي تبي تصفيه");

    document.getElementById("mafiaResult").classList.add("hidden");
}


function confirmMafiaTarget() {
    const value = document.getElementById("mafiaTarget").value;

    if (value === "") {
        alert("قوات حفتر، لازم تختاروا شخص الأول.");
        return;
    }

    mafiaTargetIndex = Number(value);

    document.getElementById("mafiaResult").textContent =
        `تمام، تسجل اختيار قوات حفتر: ${players[mafiaTargetIndex]}`;

    document.getElementById("mafiaResult").classList.remove("hidden");
}


// =====================================
// الطبيب
// =====================================

function fillDoctorPlayers() {
    fillSelect("doctorTarget", getAlivePlayers(), "اختار الشخص يلي تبي تعالجه");

    document.getElementById("doctorResult").classList.add("hidden");
}


function confirmDoctorTarget() {
    const value = document.getElementById("doctorTarget").value;

    if (value === "") {
        alert("اختار الشخص يلي تبي تعالجه.");
        return;
    }

    doctorProtectedIndex = Number(value);

    document.getElementById("doctorResult").textContent =
        `دكتور العازة اختار يعالج: ${players[doctorProtectedIndex]}`;

    document.getElementById("doctorResult").classList.remove("hidden");
}


// =====================================
// المحقق
// =====================================

function fillInvestigatorPlayers() {
    fillSelect(
        "investigatedPlayer",
        getAlivePlayers(),
        "اختار اللاعب يلي تبي تعرف ملفه"
    );

    document.getElementById("investigatorResult").classList.add("hidden");
}


function checkInvestigatedPlayer() {
    const value = document.getElementById("investigatedPlayer").value;

    if (value === "") {
        alert("اختار اللاعب يلي تبي تعرف ملفه.");
        return;
    }

    const index = Number(value);

    document.getElementById("investigatedRole").textContent =
        assignedRoles[index];

    document.getElementById("investigatorResult").classList.remove("hidden");
}


// =====================================
// التنقل بين خطوات الليل
// =====================================

function nextHostStep() {
    if (hostStepIndex === 2 && mafiaTargetIndex === null) {
        alert("لازم قوات حفتر تختار الشخص يلي بتصفيه الأول.");
        return;
    }

    if (
        hostStepIndex === 4 &&
        getPlayersWithRole("دكتور العازة").length > 0 &&
        doctorProtectedIndex === null
    ) {
        alert("لازم دكتور العازة يختار الشخص يلي بيعالجه الأول.");
        return;
    }

    hostStepIndex++;

    if (hostStepIndex >= hostSteps.length) {
        showNightResult();
        return;
    }

    displayHostStep();
}


function previousHostStep() {
    if (hostStepIndex <= 0) return;

    hostStepIndex--;
    displayHostStep();
}


// =====================================
// نتيجة الليل
// =====================================

function showNightResult() {
    hideAllHostActions();

    document.getElementById("hostNavigation").classList.add("hidden");

    document.getElementById("hostPhase").textContent = "تم الليل 🌅";
    document.getElementById("hostInstructionTitle").textContent =
        "العار لصار في الليل";

    document.getElementById("hostInstructionText").textContent =
        "النتيجة هذي للحاكم بس، وبعدها قولها للنفار.";

    const result = document.getElementById("nightResultText");

    if (mafiaTargetIndex === null) {
        result.textContent = "أمور هانية، مصار شي امس.";
    } else if (mafiaTargetIndex === doctorProtectedIndex) {
        nightVictimIndex = null;

        result.textContent =
            `دكتور العازة طلع مقوم وعالج الشخص المستهدف، ومصار شي الليلة.`;
    } else {
        nightVictimIndex = mafiaTargetIndex;

        if (!eliminatedPlayers.includes(nightVictimIndex)) {
            eliminatedPlayers.push(nightVictimIndex);
        }

        result.textContent =
            `اللاعب يلي تم تصفيته هو: ${players[nightVictimIndex]}، وكان دوره: ${assignedRoles[nightVictimIndex]}.`;
    }

    document.getElementById("nightResultPanel").classList.remove("hidden");
    updateAlivePlayersPanel();
}


// =====================================
// تصويت النهار
// =====================================

function startVoting() {
    const alive = getAlivePlayers();

    if (alive.length <= 1) {
        checkWinner();
        return;
    }

    votes = {};
    tiedPlayers = [];
    isRunoffVoting = false;

    votersList = alive.map(player => player.index);
    currentVotingIndex = 0;

    hideAllHostActions();

    document.getElementById("hostNavigation").classList.add("hidden");
    document.getElementById("hostPhase").textContent = "النهار جي ☀️";

    document.getElementById("votingPanel").classList.remove("hidden");

    prepareNextVote();
}


function prepareNextVote() {
    if (currentVotingIndex >= votersList.length) {
        finishVotingRound();
        return;
    }

    const voterIndex = votersList[currentVotingIndex];

    document.getElementById("votingTitle").textContent =
        isRunoffVoting ? "عاودوا التصويت، صار تعادل" : "تصويت النهار";

    document.getElementById("votingInstruction").textContent =
        `عطي الجهاز للنفر ${players[voterIndex]} باش يصوت بالسر.`;

    document.getElementById("voteProgress").textContent =
        `صوت ${currentVotingIndex + 1} من ${votersList.length}`;

    const voterSelect = document.getElementById("voterSelect");
    voterSelect.innerHTML = "";

    const voterOption = document.createElement("option");
    voterOption.value = voterIndex;
    voterOption.textContent = players[voterIndex];
    voterSelect.appendChild(voterOption);

    let candidates = isRunoffVoting
        ? tiedPlayers
        : getAlivePlayers().map(player => player.index);

    candidates = candidates.filter(index =>
        index !== voterIndex && isAlive(index)
    );

    fillSelect(
        "voteTarget",
        candidates.map(index => ({ index, name: players[index] })),
        "اختار النفر يلي تحسه معا حفتر"
    );

    document.getElementById("votingControls").classList.remove("hidden");
    document.getElementById("continueAfterVoteButton").classList.add("hidden");
}


function submitVote() {
    const voterIndex = Number(document.getElementById("voterSelect").value);
    const targetValue = document.getElementById("voteTarget").value;

    if (targetValue === "") {
        alert("اختار النفر يلي تبي تصوت ضده.");
        return;
    }

    const targetIndex = Number(targetValue);

    if (!isAlive(voterIndex) || !isAlive(targetIndex)) {
        alert("النفر يلي تصفى ما يقدرش يصوت ولا حد يصوت عليه.");
        return;
    }

    if (voterIndex === targetIndex) {
        alert("غبي انت؟ متقدرش تصوت ع روحك.");
        return;
    }

    if (isRunoffVoting && !tiedPlayers.includes(targetIndex)) {
        alert("في إعادة التصويت، اختاروا واحد من النفار المتعادلين بس.");
        return;
    }

    votes[voterIndex] = targetIndex;

    document.getElementById("votingControls").classList.add("hidden");

    document.getElementById("voteProgress").textContent =
        `تمام، تسجل صوت ${players[voterIndex]}.`;

    document.getElementById("continueAfterVoteButton").classList.remove("hidden");
}


function continueAfterVote() {
    currentVotingIndex++;
    prepareNextVote();
}


// =====================================
// حساب الأصوات والتعادل
// =====================================

function finishVotingRound() {
    const counts = {};

    Object.values(votes).forEach(targetIndex => {
        counts[targetIndex] = (counts[targetIndex] || 0) + 1;
    });

    const entries = Object.entries(counts);

    if (entries.length === 0) {
        showDayResult("مصارش تصويت، ومحدش بيطلع في الشوط هذا.");
        return;
    }

    const highestVotes = Math.max(...entries.map(entry => entry[1]));

    const winners = entries
        .filter(entry => entry[1] === highestVotes)
        .map(entry => Number(entry[0]));

    if (winners.length > 1) {
        if (isRunoffVoting) {
            isRunoffVoting = false;
            showDayResult(
                "مصار شي، حتى بعد ما عاودتوا التصويت. محدش بيطلع."
            );
            return;
        }

        tiedPlayers = winners;
        beginRunoffVoting();
        return;
    }

    pendingEliminationIndex = winners[0];
    isRunoffVoting = false;

    showDayResult(
        `النفر يلي شكت فيه الأغلبية هو ${players[pendingEliminationIndex]}، وخذا ${highestVotes} أصوات.`
    );
}


function beginRunoffVoting() {
    isRunoffVoting = true;
    votes = {};

    votersList = getAlivePlayers().map(player => player.index);
    currentVotingIndex = 0;

    document.getElementById("votingPanel").classList.remove("hidden");

    document.getElementById("votingInstruction").textContent =
        "صار تعادل بين: " +
        tiedPlayers.map(index => players[index]).join(" و ") +
        ". عاودوا التصويت بين النفار هذوم بس.";

    prepareNextVote();
}


// =====================================
// نتيجة التصويت
// =====================================

function showDayResult(message) {
    hideAllHostActions();

    document.getElementById("hostPhase").textContent = "نتيجة التصويت";

    if (pendingEliminationIndex !== null) {
        const index = pendingEliminationIndex;

        if (!eliminatedPlayers.includes(index)) {
            eliminatedPlayers.push(index);
        }

        lastEliminatedIndex = index;

        message +=
            ` وتمت تصفيته من اللعبة، وكان دوره: ${assignedRoles[index]}.`;

        pendingEliminationIndex = null;
    } else {
        lastEliminatedIndex = null;
    }

    document.getElementById("dayResultText").textContent = message;
    document.getElementById("dayResultPanel").classList.remove("hidden");

    updateAlivePlayersPanel();
}


// =====================================
// التحقق من الفائز
// =====================================

function checkWinnerAfterDay() {
    checkWinner();
}


function checkWinner() {
    const alive = getAlivePlayers();

    const mafiaAlive = alive.filter(player =>
        assignedRoles[player.index] === "تبع حفتر"
    ).length;

    const otherAlive = alive.length - mafiaAlive;

    hideAllHostActions();

    if (mafiaAlive === 0) {
        showGameOver(
            "فازو الغرب! 🎉",
            "قوات حفتر كلهم طلعوا من اللعبة. فازو الغرب!"
        );
        return;
    }

    if (mafiaAlive >= otherAlive) {
        showGameOver(
            "فازو عرب الشرق! 🔴",
            "عدد تبع حفتر ولى قد عدد الباقي أو أكثر. فازو عرب الشرق!"
        );
        return;
    }

    document.getElementById("newRoundButton").classList.remove("hidden");

    document.getElementById("hostInstructionTitle").textContent =
        "كمل الشوط";

    document.getElementById("hostInstructionText").textContent =
        "مازال ما فيش حد فاز. يلا نبدأوا ليلة جديدة.";

    document.getElementById("hostPhase").textContent = "نهاية الشوط";
    document.getElementById("hostNavigation").classList.add("hidden");

    updateAlivePlayersPanel();
}


function showGameOver(title, message) {
    hideAllHostActions();

    document.getElementById("hostNavigation").classList.add("hidden");
    document.getElementById("newRoundButton").classList.add("hidden");

    document.getElementById("winnerTitle").textContent = title;
    document.getElementById("winnerText").textContent = message;

    document.getElementById("gameOverPanel").classList.remove("hidden");
}


// =====================================
// ليلة جديدة
// =====================================

function startNewRound() {
    hostRound++;

    mafiaTargetIndex = null;
    doctorProtectedIndex = null;
    nightVictimIndex = null;

    votes = {};
    tiedPlayers = [];
    isRunoffVoting = false;

    pendingEliminationIndex = null;
    lastEliminatedIndex = null;

    hostStepIndex = 0;

    document.getElementById("newRoundButton").classList.add("hidden");

    displayHostStep();
}


// =====================================
// شوفوا النفار يلي مزالو
// =====================================

function showAlivePlayers() {
    const panel = document.getElementById("alivePlayersPanel");
    const alive = getAlivePlayers();

    panel.innerHTML = "<h3>النفار يلي مزالو عايشين</h3>";

    if (alive.length === 0) {
        panel.innerHTML += "<p>ما فيش نفار.</p>";
    } else {
        alive.forEach(player => {
            const p = document.createElement("p");
            p.textContent = player.name;
            panel.appendChild(p);
        });
    }

    panel.classList.toggle("hidden");
}


function updateAlivePlayersPanel() {
    const alive = getAlivePlayers();
    const dead = eliminatedPlayers.map(index => players[index]);

    let html = "<h3>حالة النفار</h3>";

    html += "<p><strong>النفار يلي مزالو عايشين:</strong></p>";

    if (alive.length === 0) {
        html += "<p>ما فيش نفار.</p>";
    } else {
        alive.forEach(player => {
            html += `<p>${player.name}</p>`;
        });
    }

    html += "<hr><p><strong>النفار يلي تم تصفيتهم:</strong></p>";

    if (dead.length === 0) {
        html += "<p>لحد توا ما تصفى حد.</p>";
    } else {
        dead.forEach(name => {
            html += `<p>${name}</p>`;
        });
    }

    document.getElementById("alivePlayersPanel").innerHTML = html;
}


// =====================================
// إعادة اللعبة
// =====================================

function restartGame() {
    players = [];
    assignedRoles = [];
    eliminatedPlayers = [];

    currentIndex = 0;
    roleRevealed = false;

    hostRound = 1;
    hostStepIndex = 0;

    mafiaTargetIndex = null;
    doctorProtectedIndex = null;
    nightVictimIndex = null;

    votes = {};
    tiedPlayers = [];
    isRunoffVoting = false;

    pendingEliminationIndex = null;
    lastEliminatedIndex = null;

    document.getElementById("playersForm").innerHTML = "";
    document.getElementById("playersSummary").classList.add("hidden");
    document.getElementById("rolesSetup").classList.add("hidden");
    document.getElementById("savePlayersBtn").classList.add("hidden");

    document.getElementById("playerCount").value = 6;

    showPage("homePage");
}
