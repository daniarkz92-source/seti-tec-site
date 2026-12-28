# Внешние инженерные сети ТЭЦ в Оскемене

Сайт дорожной карты: сводная информация, семь проектов, отчёты в Excel и админка с входом по логину и паролю.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/daniarkz92-source/seti-tec)

- `public/` страницы сайта и исходные данные, `src/worker.js` сервер: вход, правки, история.
- Логин и пароль задаются в Cloudflare как секреты `ADMIN_LOGIN` и `ADMIN_PASSWORD`. В репозиторий их не записывать.
- ФИО, примечания и история изменений отдаются только после входа.
