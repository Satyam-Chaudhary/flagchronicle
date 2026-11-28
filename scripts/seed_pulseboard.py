import getpass
import requests

BASE = "http://localhost:8000/api/v1"

session = requests.Session()


def request(method, path, **kwargs):
    response = session.request(method, BASE + path, **kwargs)

    if not response.ok:
        print(f"\nAPI error: {method} {path}")
        print(response.status_code, response.text[:500])
        response.raise_for_status()

    if response.content:
        return response.json()
    return None


print("=== PulseBoard Flagsmith Seeder ===\n")

email = input("Flagsmith email: ").strip()
password = getpass.getpass("Flagsmith password: ")

login = request("POST", "/auth/login/", json={
    "email": email,
    "password": password,
})

token = login.get("key")

if not token:
    raise RuntimeError(f"Login response did not contain a token: {login}")

session.headers.update({"Authorization": f"Token {token}"})

projects = request("GET", "/projects/")

if isinstance(projects, dict):
    projects = projects.get("results", [])

print("\nProjects:")
for i, project in enumerate(projects):
    print(f"{i}: {project['name']} (ID: {project['id']})")

project_index = int(input("\nSelect project number: "))
project = projects[project_index]
project_id = project["id"]

environments = request("GET", f"/projects/{project_id}/environments/")

if isinstance(environments, dict):
    environments = environments.get("results", [])

print("\nEnvironments:")
for i, environment in enumerate(environments):
    print(f"{i}: {environment.get('name')}")

environment_index = int(input("\nSelect environment number: "))
environment = environments[environment_index]

environment_key = environment.get("api_key")

if not environment_key:
    raise RuntimeError("Selected environment did not contain an API key.")

# Create feature definitions.
flags = [
    {"name": "new_dashboard", "default_enabled": False},
    {"name": "revenue_chart_v2", "default_enabled": False},
    {"name": "dashboard_widgets", "default_enabled": True},
    {"name": "dashboard_layout", "default_enabled": True},
]

existing_features = request("GET", f"/projects/{project_id}/features/")

if isinstance(existing_features, dict):
    existing_features = existing_features.get("results", [])

existing_names = {feature["name"] for feature in existing_features}

print("\nCreating features...")

for flag in flags:
    if flag["name"] in existing_names:
        print(f"Already exists: {flag['name']}")
        continue

    payload = {
        "name": flag["name"],
        "default_enabled": flag["default_enabled"],
        "type": "STANDARD",
        "project": project_id,
    }

    created = request(
        "POST",
        f"/projects/{project_id}/features/",
        json=payload,
    )

    print(f"Created: {flag['name']}")

print("\nDone creating feature definitions.")
print("Flagsmith project:", project["name"])
print("Environment:", environment.get("name"))
print("You can now inspect the flags in the Flagsmith UI.")

