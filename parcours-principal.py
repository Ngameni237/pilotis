"""Parcours navigateur (Playwright). Prérequis : pip install playwright && python -m playwright install chromium.
Démarrez l'application en mode démo puis : PILOTIS_URL=http://localhost:3000 python3 test/e2e/parcours-principal.py"""
import sys, os, json
from playwright.sync_api import sync_playwright
BASE = os.environ.get("PILOTIS_URL", "http://127.0.0.1:3000")
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None, args=["--no-sandbox"])
    page = b.new_page(viewport={"width": 1280, "height": 860})
    page.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
    page.on("console", lambda m: errors.append(f"CONSOLE {m.type}: {m.text}") if m.type == "error" else None)
    page.goto(BASE + "/")
    page.wait_for_selector("#loginName", state="visible")
    page.fill("#loginName", "admin"); page.fill("#loginPassword", "demo1234")
    page.click("#loginForm button[type=submit]")
    page.wait_for_selector("#app:not(.hidden)", timeout=10000)
    page.wait_for_selector(".kpi", timeout=10000)
    print("dashboard kpis:", page.locator(".kpi").count())
    page.screenshot(path="e2e-captures/1-dashboard.png", full_page=True)

    page.goto(BASE + "/#/c/invoices"); page.wait_for_selector("#rows tr", timeout=10000)
    print("factures listées:", page.locator("#rows tr").count())
    page.screenshot(path="e2e-captures/2-factures.png", full_page=True)

    # Nouvelle facture avec deux lignes
    page.goto(BASE + "/#/c/invoices"); page.wait_for_selector("#newBtn")
    page.click("#newBtn"); page.wait_for_selector("#recordForm")
    page.select_option("#f_customer", index=1)
    page.click("[data-add-line='lines']")
    rows = page.locator("[data-lines='lines'] tbody tr")
    print("lignes après ajout:", rows.count())
    rows.nth(0).locator("[data-lf='articleId']").select_option(index=1)
    rows.nth(0).locator("[data-lf='qty']").fill("2")
    rows.nth(0).locator("[data-lf='unitPrice']").fill("2600")
    page.click("#recordForm button[type=submit]")
    page.wait_for_timeout(800)
    toast = page.locator(".toast").all_inner_texts()
    print("toasts création:", toast)
    page.screenshot(path="e2e-captures/3-apres-creation.png", full_page=True)

    # Confirmer la dernière facture brouillon
    drafts = page.locator("#rows tr:has(.badge:text('Brouillon'))")
    print("brouillons:", drafts.count())
    if drafts.count():
        page.once("dialog", lambda d: d.accept())
        drafts.first.locator("button:text('Confirmer')").click()
        page.wait_for_timeout(900)
        print("toasts confirmation:", page.locator(".toast").all_inner_texts())

    # Encaissement d'une facture confirmée
    page.wait_for_timeout(300)
    btn = page.locator("button:text('Encaisser le solde')").first
    if btn.count():
        btn.click(); page.wait_for_selector("#recordForm")
        page.click("#recordForm button[type=submit]"); page.wait_for_timeout(900)
        print("toasts encaissement:", page.locator(".toast").all_inner_texts())

    # Document imprimable
    page.locator("button:text('Voir')").first.click(); page.wait_for_selector("#docDialog[open]")
    page.screenshot(path="e2e-captures/4-document.png")
    page.keyboard.press("Escape")

    # Paie et trésorerie
    page.goto(BASE + "/#/r/payroll"); page.wait_for_selector("#reportBody table", timeout=10000)
    page.screenshot(path="e2e-captures/5-paie.png", full_page=True)
    page.goto(BASE + "/#/r/pnl"); page.wait_for_selector(".kpi", timeout=10000)
    page.goto(BASE + "/#/c/stock"); page.wait_for_timeout(500)
    page.goto(BASE + "/#/c/transactions"); page.wait_for_timeout(500)
    page.goto(BASE + "/#/audit"); page.wait_for_timeout(500)
    print("journal lignes:", page.locator("table tbody tr").count())
    page.goto(BASE + "/#/settings"); page.wait_for_timeout(400)
    page.goto(BASE + "/#/dashboard"); page.wait_for_selector(".kpi", timeout=10000)
    page.wait_for_timeout(1000)
    page.screenshot(path="e2e-captures/6-dashboard-final.png", full_page=True)
    print("ERREURS JS:", errors if errors else "aucune")
    b.close()
