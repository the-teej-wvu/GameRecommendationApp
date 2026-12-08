# GameRecommendationApp
MIST 353 Group Project

CreateTables.sql is mostly abandoned now, it's now co-joined with load_games.py; Meaning that all the create tables that were in CreateTables.sql are now just ran under load_games.py, this was done to add more than 300 games more effectively withought running into drop table conflicts. 

The database should be populated now for everything with 5000 games with varying information on each including developer and so on so forth. 

Historical note: Pandas is only needed to regenerate `populate.sql` from the CSV; the generated SQL can be run directly in SQL Server.


## API and web app

The `API` folder contains the FastAPI route file `main_apis.py`, a shared SQL Server connector and procedure executor, and one small Python function file per SQL procedure. The `UI` folder contains a React/Vite client. The SQL procedures are defined in `Data/ProgrammingObjects.sql`.

### Setup for each group member

The shared GitHub repository contains the application code, SQL files, and CSV data. The shared Azure SQL database is already set up, so group members do **not** need to create or populate the database or run the SQL setup scripts. In particular, `populate.sql` drops and recreates tables; rerunning it can erase user accounts and libraries.

Each member does the following on their own computer after cloning the repository. Commands below assume a terminal opened at the repository root (`GameRecommendationApp`).

1. Install Python, Node.js/npm, Azure CLI, and Microsoft ODBC Driver 18 for SQL Server. Use the official [Azure CLI installation guide](https://learn.microsoft.com/cli/azure/install-azure-cli/) and [ODBC Driver installation guide](https://learn.microsoft.com/sql/connect/odbc/download-odbc-driver-for-sql-server).
2. Create a Python virtual environment and install the requirements.

   **Linux/macOS:**

   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   python -m pip install --upgrade pip
   python -m pip install -r requirements.txt
   ```

   **Windows PowerShell:**

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install --upgrade pip
   python -m pip install -r requirements.txt
   ```

3. Create your local environment file by copying `API/.env.example` to `API/.env`. This local file is git-ignored and is not included when teammates clone the repo.

   **Linux/macOS:** `cp API/.env.example API/.env`

   **Windows PowerShell:** `Copy-Item API/.env.example API/.env`

   Edit `API/.env` and enter the shared database's exact `DB_SERVER` and `DB_NAME` values. Get these from the project database administrator/team setup; for Azure SQL, the server usually has this format: `tcp:<server-name>.database.windows.net,1433`. Keep `DB_AUTH_MODE=entra`, `DB_ENCRYPT=yes`, and `DB_TRUST_SERVER_CERTIFICATE=no`. Do not add SQL usernames, passwords, or access tokens. Generate a private app signing secret and put it in `APP_SECRET`:

   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(48))"
   ```

   Each member should use their own generated `APP_SECRET`. The local `API/.env` is git-ignored; never commit it. The checked-in `.env.example` is a template, not the file the API loads.

4. Sign in with the Entra account that has access to the shared database. Use the tenant ID supplied by the project administrator/team:

   ```bash
   az login --tenant <tenant-id>
   az account show --query tenantId --output tsv
   ```

   Confirm the displayed tenant ID is the expected one. Azure CLI caches the sign-in; run `az login` again if the session expires or you switch accounts/tenants. `DefaultAzureCredential` uses the local Azure CLI sign-in to get a database token. See [Azure Identity local development authentication](https://learn.microsoft.com/azure/developer/python/sdk/authentication/local-development-dev-accounts). Each Entra account must already have permission to the shared database.

5. With `.venv` activated, test the database connection from the repository root:

   ```bash
   python API/test_db_connection.py
   ```

   A successful check prints the connected server and database. If it fails, confirm the `.env` server/database values, Entra tenant and database permissions, Azure CLI sign-in, and ODBC Driver 18 installation.

6. Start the API from the repository root, with `.venv` still activated:

   ```bash
   uvicorn API.main_apis:app --reload
   ```

   API docs are at `http://localhost:8000/docs`. Leave this terminal running while using the frontend.

7. In a second terminal, install and start the React frontend:

   ```bash
   cd UI
   npm install
   npm run dev
   ```

   The frontend defaults to `http://localhost:8000` for the API. Set `VITE_API_URL` if your API runs at a different address.

### Deploy the combined app to Azure App Service

The GitHub Actions workflow in `.github/workflows/azure-webapp.yml` builds the Vite client and deploys it with the FastAPI app. Create a **Linux Web App** with the Python 3.13 runtime, then configure these settings in **Settings → Environment variables**:

- `SCM_DO_BUILD_DURING_DEPLOYMENT=true` so App Service installs the root `requirements.txt` during ZIP deployment.
- `DB_SERVER`, `DB_NAME`, `DB_AUTH_MODE=entra`, `DB_ENCRYPT=yes`, and `DB_TRUST_SERVER_CERTIFICATE=no` using the same values as `API/.env.example`.
- `APP_SECRET` set to a newly generated private value (do not use the example value).
- Set the Web App's **Startup Command** to `bash startup.sh`.

Enable the Web App's system-assigned managed identity, then have the database administrator create/grant that identity an Entra database user with the app's required procedure permissions. The API uses `DefaultAzureCredential`, which uses the managed identity in App Service. The Linux App Service image includes the ODBC driver used by the database connector.

In the GitHub repository, add Actions secrets named `AZURE_WEBAPP_NAME` and `AZURE_WEBAPP_PUBLISH_PROFILE`. Download the publish profile from the Web App's Overview page. Push to `main` or manually run **Build and deploy to Azure Web App** from the Actions tab. The workflow builds the UI into `UI/dist`; FastAPI serves it at the app root and handles API requests on the same origin.

The SQL server must support Microsoft Entra authentication (for example, Azure SQL Database, Azure SQL Managed Instance, or an appropriately configured SQL Server). For Azure SQL Entra user setup, see [Microsoft's configuration guide](https://learn.microsoft.com/azure/azure-sql/database/authentication-aad-configure?view=azuresql).

If registration or login returns HTTP 400, inspect the API terminal for the SQL Server error. The API requires the procedures in `Data/ProgrammingObjects.sql`; connect to the shared database and run that script to create or update them. It uses `CREATE OR ALTER PROCEDURE` and includes a guarded rename from the legacy `UserGame.OnlineStatus` column to `Status`, preserving its values; it does not reset users or catalog data. If the procedures exist but SQL reports an execute permission error, ask the database administrator to grant the group's Entra database principal permission to execute the procedures.

App registration lets the person signing up choose `user` or `admin`. Admin accounts can manage the catalog and refresh recommendations for all users, so only trusted people should choose that role. App login/passwords are separate from Microsoft Entra database authentication, and passwords are stored as salted scrypt hashes. Logout clears the browser's short-lived bearer token; because tokens are stateless, logout does not revoke a copied token before its 12-hour expiry.

The CSV source provides publisher data, which the loader currently also uses for `Developer`; it does not contain a separate developer field. `CreateTables.sql` and the loader-generated schema now use the same `UserGame.Status`, generated user/recommendation IDs, and rating range. `InsertData.sql` is still empty; catalog inserts come from the CSV loader.
