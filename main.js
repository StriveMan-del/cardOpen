class Rotator {
    constructor(element) {
        this.element = element;
        this.angle = 0;
        this.isRunning = false;
        this.animationId = null;
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    spinTo(duration = 3000, extraSpins = 6, landOn = 180) {
        return new Promise((resolve) => {
            this.stop();

            const startAngle = this.angle;
            const currentMod = ((startAngle % 360) + 360) % 360;
            let delta = landOn - currentMod;
            if (delta <= 0) delta += 360;
            const targetAngle = startAngle + delta + 360 * extraSpins;

            const startTime = performance.now();

            const easeInOutQuint = t =>
                t < 0.5
                    ? 16 * t * t * t * t * t
                    : 1 - Math.pow(-2 * t + 2, 5) / 2;

            const step = (now) => {
                const t = Math.min((now - startTime) / duration, 1);
                const eased = easeInOutQuint(t);

                this.angle = startAngle + (targetAngle - startAngle) * eased;
                this.element.style.transform = `rotateY(${this.angle}deg)`;

                if (t < 1) {
                    this.animationId = requestAnimationFrame(step);
                } else {
                    this.isRunning = false;
                    this.animationId = null;
                    resolve();
                }
            };

            this.isRunning = true;
            this.animationId = requestAnimationFrame(step);
        });
    }
}

const packsContainer = document.getElementById('packsContainer');

const PACK_FRONT = 'assets/card.png';
const MYSTERY_IMG = 'assets/mysteri.png';

function buildPack(cardBackSrc) {
    const pack = document.createElement('div');
    pack.className = 'pack';
    pack.innerHTML = `
        <div class="card-inner">
            <div class="card-front">
                <img src="${PACK_FRONT}">
            </div>
            <div class="card-back">
                <div class="card-back-mystery">
                    <img src="${MYSTERY_IMG}">
                </div>
                <div class="card-back-reveal">
                    <img src="${cardBackSrc}">
                </div>
            </div>
        </div>
    `;
    return pack;
}

/**
 * @param {string[]} cardPaths – пути к картам, которые выпали (длина = кол-во паков: 1 или 3)
 */
function renderBooster(cardPaths) {
    packsContainer.innerHTML = '';
    packsContainer.classList.toggle('packs--triple', cardPaths.length === 3);

    return cardPaths.map(cardSrc => {
        const pack = buildPack(cardSrc);
        packsContainer.appendChild(pack);
        return {
            pack,
            rotator: new Rotator(pack.querySelector('.card-inner')),
            cardBackEl: pack.querySelector('.card-back'),
        };
    });
}

async function openBooster(cardPaths) {
    const packs = renderBooster(cardPaths);

    // Крутятся одновременно, раскрываются по очереди
    await Promise.all(packs.map(p => p.rotator.spinTo(3000, 6, 180)));

    for (const p of packs) {
        p.cardBackEl.classList.add('is-revealed');
        await new Promise(r => setTimeout(r, 400));
    }

    // После открытия вешаем клик на каждый пак — по клику откроется заново тем же набором карт
    packs.forEach(p => {
        p.pack.addEventListener('click', () => openBooster(cardPaths), { once: true });
    });
}

// ============================================================
//  Тестовый запуск по клику на пустой контейнер (первый показ)
// ============================================================
packsContainer.addEventListener('click', function firstClick() {
    packsContainer.removeEventListener('click', firstClick);

    // Тестовые данные — 1 карта, mystery.png уже подставлен внутри buildPack
    openBooster(['assets/cards/legendary.png']);

    // Для теста тройного бустера раскомментируйте вместо строки выше:
    //openBooster(['assets/cards/legendary.png', 'assets/cards/legendary.png', 'assets/cards/legendary.png']);
});