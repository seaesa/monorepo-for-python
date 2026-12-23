# Changelog

## [1.0.0](https://github.com/seaesa/monorepo-for-python/compare/v0.0.1...v1.0.0) (2026-12-23)


### ⚠ BREAKING CHANGES

* **api:** a database created by the old migrations must be recreated.
* **tasks:** /todos is now /tasks and `completed` is now `status`. The migration renames the table, so stop the running API before applying it.

### Features

* **files:** store files in S3-compatible storage by signed links ([3384274](https://github.com/seaesa/monorepo-for-python/commit/33842745267de0b3d260dd44ee11ff124d8213ee))
* initial commit ([a9d8a2a](https://github.com/seaesa/monorepo-for-python/commit/a9d8a2a87815d33ceb3b1e392f870101f12ca615))
* **tasks:** rename todos to tasks and add an overview page ([8c4b1ef](https://github.com/seaesa/monorepo-for-python/commit/8c4b1ef0eb0c8d6711caadcc2a9182e9002155aa))
* **web:** build the signed-out screens on the blocks.so login card ([02cf015](https://github.com/seaesa/monorepo-for-python/commit/02cf0158424a118544f26398c8176f74eb23e55d))


### Bug Fixes

* **api:** state in the contract that push tokens hold no NUL ([25e1dab](https://github.com/seaesa/monorepo-for-python/commit/25e1dab749fa118a953fe5f5102d8bb7ea322324))
* **deps:** patch vulnerable packages and update Expo ([cfb2eaa](https://github.com/seaesa/monorepo-for-python/commit/cfb2eaa245c27e088d8866a00b31d98e24f97509))
* **mobile:** align with vega and render on the server ([e35cc42](https://github.com/seaesa/monorepo-for-python/commit/e35cc4217850c57d43fb2e746d545ef566884817))
* **mobile:** open the login screen when signed out ([4370e59](https://github.com/seaesa/monorepo-for-python/commit/4370e59ac4103710de401c6f78e0aa5074df5826))
* **repo:** run lint:disable without a pager so pushing from a terminal does not hang ([674ffa6](https://github.com/seaesa/monorepo-for-python/commit/674ffa6fa1428d2b50ef148d04364c04d8f6147f))
* **web:** show form errors on submit in our own words ([afff5c4](https://github.com/seaesa/monorepo-for-python/commit/afff5c4d77bbf6cc996de00d8009c1630c6dba0c))


### Refactoring

* **api:** replace the migrations with one initial schema ([c2cf157](https://github.com/seaesa/monorepo-for-python/commit/c2cf157e1a940a64663611d058fe177c05565ac7))
