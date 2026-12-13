"""Droits d'accès par rôle et vue mobile (Playwright). Voir parcours-principal.py pour les prérequis."""
import sys, os
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("PILOTIS_URL", "http://127.0.0.1:3000")
errors, results = [], []
def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None, args=["--no-sandbox"])
    page = b.new_page(viewport={"width": 1280, "height": 860})
    page.on("pageerror", lambda e: errors.append(f"PAGEERROR {e}"))
    page.on("console", lambda m: errors.append(f"CONSOLE {m.text}") if m.type == "error" and "404" not in m.text else None)
    def login(user):
        page.goto(BASE + "/"); page.wait_for_selector("#loginName", state="visible")
        page.fill("#loginName", user); page.fill("#loginPassword", "demo1234"); page.click("#loginForm button[type=submit]")
        page.wait_for_selector("#app:not(.hidden)", timeout=10000); page.wait_for_timeout(600)
    # 1. Administrateur : création d'un article, d'un employé, d'un utilisateur
    login("admin")
    page.goto(BASE + "/#/c/articles"); page.wait_for_selector("#newBtn")
    page.click("#newBtn"); page.wait_for_selector("#recordForm")
    page.fill("#f_name", "Bonbon fraise test"); page.fill("#f_sku", "BFT-01")
    page.fill("#f_purchasePrice", "1500"); page.fill("#f_salePrice", "2200"); page.fill("#f_threshold", "5")
    page.click("#recordForm button[type=submit]"); page.wait_for_timeout(700)
    check("création article", page.locator("#rows", has_text="Bonbon fraise test").count() == 1)
    page.goto(BASE + "/#/c/employees"); page.wait_for_selector("#newBtn"); page.click("#newBtn")
    page.wait_for_selector("#recordForm"); page.fill("#f_name", "Nouvel Employé Test")
    page.select_option("#f_role", "Rouleur"); page.fill("#f_hourlyRate", "2500"); page.fill("#f_hiredOn", "2026-11-01")
    page.click("#recordForm button[type=submit]"); page.wait_for_timeout(700)
    check("création employé", page.locator("#rows", has_text="Nouvel Employé Test").count() == 1)
    page.goto(BASE + "/#/c/users"); page.wait_for_selector("#newBtn"); page.click("#newBtn"); page.wait_for_selector("#recordForm")
    page.fill("#f_login", "test.user"); page.fill("#f_name", "Utilisateur Test"); page.select_option("#f_role", "stock")
    page.fill("#f_password", "motdepasse-test")
    page.click("#recordForm button[type=submit]"); page.wait_for_timeout(700)
    check("création utilisateur", page.locator("#rows", has_text="test.user").count() == 1, "; ".join(page.locator(".toast").all_inner_texts()))
    # Mot de passe absent des listes
    check("mot de passe non affiché", "passwordHash" not in page.content() and "motdepasse-test" not in page.content())
    # Paramètres : modifier la devise de l'entreprise
    page.goto(BASE + "/#/settings"); page.wait_for_selector("#settingsForm")
    page.fill("#settingsForm input[name=legalName]", "Entreprise Démo Modifiée")
    page.click("#settingsForm button[type=submit]"); page.wait_for_timeout(600)
    check("paramètres enregistrés", page.locator(".toast", has_text="Paramètres enregistrés").count() >= 1)
    page.goto(BASE + "/#/dashboard"); page.wait_for_selector(".kpi"); page.wait_for_timeout(1200)
    page.screenshot(path="e2e-captures/dash2.png", full_page=True)
    # Déconnexion
    page.click("#logoutBtn"); page.wait_for_selector("#login", state="visible")
    check("déconnexion", page.is_visible("#login"))
    # 2. Lecteur : aucun bouton d'écriture
    login("lecture")
    page.goto(BASE + "/#/c/customers"); page.wait_for_selector("#rows tr"); page.wait_for_timeout(300)
    check("lecteur : pas de bouton Nouveau", page.locator("#newBtn").count() == 0)
    check("lecteur : pas de Supprimer", page.locator("button:text('Supprimer')").count() == 0)
    page.goto(BASE + "/#/audit"); page.wait_for_timeout(500)
    check("lecteur : pas de journal", page.locator("#nav a[href='#/audit']").count() == 0)
    page.click("#logoutBtn"); page.wait_for_timeout(300)
    # 3. Caissier : écriture trésorerie seulement
    login("caissier")
    page.goto(BASE + "/#/c/transactions"); page.wait_for_selector("#newBtn", timeout=8000)
    check("caissier : écriture possible", page.locator("#newBtn").count() == 1)
    page.click("#logoutBtn"); page.wait_for_timeout(300)
    # 4. Mobile
    m = b.new_page(viewport={"width": 390, "height": 800})
    m.on("pageerror", lambda e: errors.append(f"MOBILE PAGEERROR {e}"))
    m.goto(BASE + "/"); m.wait_for_selector("#loginName", state="visible")
    m.fill("#loginName", "admin"); m.fill("#loginPassword", "demo1234"); m.click("#loginForm button[type=submit]")
    m.wait_for_selector(".kpi", timeout=10000); m.wait_for_timeout(1200)
    m.screenshot(path="e2e-captures/mobile.png")
    check("mobile : menu masqué", not m.is_visible("#sidebar") or m.evaluate("getComputedStyle(document.querySelector('#sidebar')).transform") != "none")
    b.close()
print("\n".join(f"{'OK ' if ok else 'KO '} {n} {d}" for n, ok, d in results))
print("ERREURS JS:", errors or "aucune")
