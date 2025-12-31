if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('SW зареєстровано!', reg))
            .catch(err => console.log('Помилка:', err));
    });
}

// Завантаження меню (Task 6)
fetch('/api/menu.json')
    .then(res => res.json())
    .then(menu => {
        const ul = document.createElement('ul');
        menu.forEach(item => {
            const li = document.createElement('li');
            li.textContent = `${item.name} - ${item.price} ₴`;
            ul.appendChild(li);
        });
        document.getElementById('menu-container').appendChild(ul);
    })
    .catch(() => console.log('Не вдалося завантажити меню (і немає в кеші)'));

// Виявлення офлайн режиму (Task 4)
window.addEventListener('online', () => document.getElementById('offline').style.display = 'none');
window.addEventListener('offline', () => document.getElementById('offline').style.display = 'block');

// Background Sync (Task 7)
async function placeOrder() {
    const reg = await navigator.serviceWorker.ready;
    if ('sync' in reg) {
        await reg.sync.register('send-order');
        alert('Замовлення в черзі! Відправиться автоматично, коли з\'явиться інтернет.');
    } else {
        alert('Sync не підтримується цим браузером');
    }
}

// Слухач повідомлень від SW (про успішну синхронізацію)
navigator.serviceWorker.addEventListener('message', event => {
    alert(event.data);
});

// Оновлення SW (Task 5)
async function updateSW() {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return alert('Немає активного SW');
    
    reg.update(); // Перевіряємо наявність змін

    reg.addEventListener('updatefound', () => {
        const newSW = reg.installing;
        newSW.addEventListener('statechange', () => {
            if (newSW.state === 'installed' && navigator.serviceWorker.controller) {
                if (confirm('Доступна нова версія! Оновити?')) {
                    newSW.postMessage({ action: 'skipWaiting' });
                }
            }
        });
    });
}

navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload());