.PHONY: backend-test backend-run frontend-install frontend-run frontend-build

backend-test:
	cd backend && python -c "import os, pytest; os.environ['NS_AUTOCREATE'] = '0'; raise SystemExit(pytest.main())"

backend-run:
	cd backend && uvicorn app.main:app --reload --port 8000

frontend-install:
	npm --prefix frontend install

frontend-run:
	npm --prefix frontend run dev

frontend-build:
	npm --prefix frontend run build
