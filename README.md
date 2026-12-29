# Assignment 3: API and Database Integration with PostgreSQL

**Student:** Yernar Umirgaliyev  
**Group:** SE-2508

## Objective

In Assignment 2 my API kept profiles in a JavaScript array, so after every restart only the sample data was left.
Here I replaced the array with a PostgreSQL table, and now the saved profiles stay after a restart.

I continued the code from Assignment 2. This task needs only one table, `profiles`, so I removed the skills routes.
The field `title` is now called `professional_title`, and `bio` is optional.

## Project structure

```
portfolio-postgres-api/
├── app.js                        # Middleware, routes, database check, start on port 3000
├── config/
│   └── db.js                     # Loads .env, creates one shared pg.Pool, checks the connection
├── database/
│   ├── schema.sql                # CREATE TABLE profiles
│   └── seed.sql                  # INSERT three fictional profiles
├── routes/
│   └── profileRoutes.js          # Connects URLs and methods to middleware and controllers
├── controllers/
│   └── profileController.js      # Reads the request, calls the model, sends the response
├── models/
│   └── profileModel.js           # All SQL queries
├── middleware/
│   ├── logger.js                 # Logs method, URL, status code and time
│   ├── validate.js               # Checks id, title filter and request body
│   └── errorHandler.js           # 404 for unknown routes and the error handler
├── utils/
│   └── HttpError.js              # Error class with an HTTP status code
├── postman/
│   └── Portfolio_PostgreSQL_API.postman_collection.json
├── screenshots/                  # Screenshots for this report
├── .env.example                  # Settings with placeholders instead of real values
└── package.json
```

## How to run

You need Node.js and PostgreSQL.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and write your PostgreSQL user and password there.

3. Create the database and run both scripts, first the table and then the data:

   ```bash
   psql -U postgres -c "CREATE DATABASE portfolio_db;"
   psql -U postgres -d portfolio_db -f database/schema.sql
   psql -U postgres -d portfolio_db -f database/seed.sql
   ```

   If Windows does not find `psql`, use the full path (`"C:\Program Files\PostgreSQL\17\bin\psql.exe"`).
   It is also possible in pgAdmin: create `portfolio_db`, open Query Tool and run the two files there.

4. Start the server:

   ```bash
   npm start
   ```

The API works on http://localhost:3000. The SQL scripts are needed only the first time. If port 3000 is busy (for
example, the server from Assignment 2 is still running), the app prints an error and stops.

The requests for testing are in `postman/Portfolio_PostgreSQL_API.postman_collection.json`, this file can be
imported into Postman.

---

## Step 1: Configure the project

I took the Assignment 2 project and installed two more packages:

```bash
npm install pg dotenv
```

`pg` is the PostgreSQL client for Node.js, and `dotenv` loads the settings from the `.env` file into `process.env`.
`express.json()` and port 3000 are the same as before.

The database password is only in `.env` on my computer. Before the first commit I added `.env` and `node_modules/`
to `.gitignore`, so they do not get to GitHub. The repository has `.env.example` with placeholders instead.

**Packages, `.gitignore` and `.env.example`**

![Step 1 - packages, .gitignore and .env.example](screenshots/step1-configure.png)

## Step 2: Connect Node.js to PostgreSQL

`config/db.js` reads `.env` and creates one `pg.Pool` for the whole app. The pool keeps a few connections open.
A query takes a free one and gives it back when it is done, so the app does not have to connect to the database
again for every request.

Before Express starts, the app runs this query through the pool:

```sql
SELECT current_database() AS db
```

If the answer is `portfolio_db`, the server starts. If something is wrong, it does not start and prints a short message.

**Normal start**

![Step 2 - connected to portfolio_db](screenshots/step2-connected.png)

**Start with a wrong password**

![Step 2 - wrong password](screenshots/step2-failed.png)

`28P01` is the PostgreSQL code for a wrong password. I print only the code, because the full error text has the user
name in it. Two more codes I got while testing: `3D000` when the database does not exist and `ECONNREFUSED` when
PostgreSQL is not running or the port is wrong.

## Step 3: Create and populate the table

`database/schema.sql` creates the table `profiles`:

| Column               | Type           | Constraint or default       |
|----------------------|----------------|-----------------------------|
| `id`                 | `SERIAL`       | `PRIMARY KEY`               |
| `name`               | `VARCHAR(100)` | `NOT NULL`                  |
| `email`              | `VARCHAR(150)` | `UNIQUE NOT NULL`           |
| `professional_title` | `VARCHAR(100)` | `NOT NULL`                  |
| `bio`                | `TEXT`         | optional                    |
| `created_at`         | `TIMESTAMP`    | `DEFAULT CURRENT_TIMESTAMP` |

`database/seed.sql` adds three fictional people: a Backend Developer, a Frontend Developer and a Data Analyst.
There is no `id` and `created_at` in my `INSERT`, because PostgreSQL fills them in itself.

**`SELECT * FROM profiles ORDER BY id` after both scripts**

![Step 3 - three rows in the table](screenshots/step3-table.png)

## Step 4: MVC structure

The folders are the same as in Assignment 2. The biggest change is in the model: it worked with an array before, and
now it sends SQL queries. The controller has no SQL, it calls the functions of the model and sends the response.

For example, this is what happens after `GET /api/profiles/1`:

1. The logger and `express.json()` run first, then `routes/profileRoutes.js` finds the route `/:id`.
2. `validateId` checks that `1` is a positive integer.
3. The controller `getProfileById` calls `Profile.findById(1)`.
4. The model sends the query through the pool:

   ```js
   const result = await pool.query('SELECT * FROM profiles WHERE id = $1', [id]);
   return result.rows[0];
   ```

5. The controller sends this row as JSON. If there is no such row, the answer is 404.

`$1` is a placeholder, and the value is in a separate array. PostgreSQL gets the SQL text and the values apart, so a
value cannot change the query. I tried to save the title `O'Brien; DROP TABLE profiles;--`, and it was saved as
normal text.

**INSERT and UPDATE in `models/profileModel.js`**

![Step 4 - queries in the model](screenshots/step4-model.png)

## Step 5: Endpoints

Base URL: `http://localhost:3000`

| Method | Endpoint                        | SQL                    | Success                         |
|--------|---------------------------------|------------------------|---------------------------------|
| GET    | `/api/profiles`                 | `SELECT`               | 200, array of profiles          |
| GET    | `/api/profiles?title=developer` | `SELECT ... ILIKE $1`  | 200, array (`[]` if no matches) |
| GET    | `/api/profiles/:id`             | `SELECT ... WHERE id`  | 200, one profile                |
| POST   | `/api/profiles`                 | `INSERT ... RETURNING` | 201, new profile with ID        |
| PUT    | `/api/profiles/:id`             | `UPDATE ... RETURNING` | 200, updated profile            |
| DELETE | `/api/profiles/:id`             | `DELETE`               | 204, no body                    |

Body for POST and PUT, `bio` can be skipped:

```json
{
    "name": "Dana",
    "email": "dana@example.com",
    "professional_title": "Designer",
    "bio": "I design web pages."
}
```

The filter looks for a part of the title and ignores upper and lower case, so `developer` finds both the Backend and
the Frontend Developer.

PUT replaces the whole profile. If there is no `bio` in the body, it becomes `null`. The client cannot change `id` and
`created_at`, because the controller takes only the four fields above from the body. Emails are saved in lower case,
so `Dana@example.com` and `dana@example.com` are the same email for the API.

## Step 6: Validation and error handling

`middleware/validate.js` checks the data before the controller. I also check the length there, because the columns
have limits (100 and 150 characters).

| Status | When                                                                                 |
|--------|--------------------------------------------------------------------------------------|
| 400    | A required field is missing or blank, wrong email format, text is too long, broken JSON, ID is not a positive integer |
| 404    | There is no such profile or route                                                    |
| 409    | Another profile already uses this email                                              |
| 500    | Unexpected error                                                                     |

All errors go to one handler, `middleware/errorHandler.js`, and look the same:

```json
{
    "status": 400,
    "error": "Bad Request",
    "message": "Validation failed",
    "details": ["name is required and must be a non-empty string"]
}
```

For duplicate emails I do not make a separate `SELECT` before saving. The column is `UNIQUE`, so PostgreSQL refuses the
row itself with the code `23505`, and the error handler turns this code into 409. It also works when two requests with
the same email come at the same time.

With 500 the client gets only `Internal server error`, and the real error is printed in the server console. To check
it, I renamed the table in PostgreSQL, sent `GET /api/profiles` and then renamed the table back.

**Error 500 without database details**

![Step 6 - 500 without database details](screenshots/step6-server-error.png)

## Step 7: Testing with Postman

Before testing, the table had only the three seed profiles. I sent the requests in the order from the task and wrote
down the results.

| # | Request | Expected | Actual |
|---|---------|----------|--------|
| 1 | `GET /api/profiles` | 200, three profiles | 200, IDs 1, 2, 3 |
| 2 | `GET /api/profiles?title=developer` | 200, two developers | 200, Backend and Frontend Developer |
| 3 | `GET /api/profiles?title=astronaut` | 200, `[]` | 200, `[]` |
| 4 | `POST /api/profiles` (Dana, Designer) | 201, new ID | 201, ID 4 |
| 5 | Restart Node.js, then `GET /api/profiles/4` | 200, the same profile | 200, ID 4, dana@example.com |
| 6 | `SELECT` in PostgreSQL | Same ID and email | ID 4, dana@example.com |
| 7 | `PUT /api/profiles/4` (Data Engineer) | 200, new title | 200, Data Engineer, same ID and `created_at` |
| 8 | `SELECT` in PostgreSQL | Data Engineer | Data Engineer |
| 9 | The same POST as in test 4 | 409 | 409, `Another profile already uses this email address` |
| 10 | `POST` without `name` | 400 | 400, `name is required and must be a non-empty string` |
| 11 | `GET /api/profiles/abc` | 400 | 400, `Invalid id "abc". Id must be a positive integer` |
| 12 | `GET /api/unknown` | 404 | 404, `Route GET /api/unknown not found` |
| 13 | `DELETE /api/profiles/4` | 204, empty body | 204, empty body |
| 14 | `GET /api/profiles/4` | 404 | 404, `Profile with id 4 not found` |
| 15 | `GET /api/profiles` | Three original profiles | 200, IDs 1, 2, 3 |

**Test 1. All profiles (200)**

![Test 1](screenshots/01-get-all.png)

**Test 2. Developer filter (200)**

![Test 2](screenshots/02-filter-developer.png)

**Test 3. Title without matches (200, empty array)**

![Test 3](screenshots/03-filter-no-match.png)

**Test 4. Create a profile (201)**

![Test 4](screenshots/04-create.png)

**Test 5. The same profile after restarting Node.js (200)**

I stopped the server with Ctrl+C and started it again. I did not run the SQL scripts.

![Test 5 - restart in the terminal](screenshots/05-restart-terminal.png)

![Test 5 - profile after the restart](screenshots/05-get-after-restart.png)

**Test 6. The same ID and email in PostgreSQL**

![Test 6](screenshots/06-db-after-restart.png)

**Test 7. Change the title (200)**

![Test 7](screenshots/07-update.png)

**Test 8. The new title in PostgreSQL**

![Test 8](screenshots/08-db-after-update.png)

**Test 9. Duplicate email (409)**

![Test 9](screenshots/09-duplicate-email.png)

**Test 10. No name (400)**

![Test 10](screenshots/10-missing-name.png)

**Test 11. Invalid ID (400)**

![Test 11](screenshots/11-invalid-id.png)

**Test 12. Unknown route (404)**

![Test 12](screenshots/12-unknown-route.png)

**Test 13. Delete the profile (204)**

![Test 13](screenshots/13-delete.png)

**Test 14. The deleted profile is not found (404)**

![Test 14](screenshots/14-get-deleted.png)

**Test 15. The three original profiles are still there (200)**

![Test 15](screenshots/15-three-remain.png)

---

## Reflection

**Persistence.** In Assignment 2 the profiles were in the memory of the Node.js process and disappeared together with
it. Now Node.js only sends queries, and PostgreSQL keeps the rows on disk. PostgreSQL is a separate program, so I can
stop my server and the data does not change. I created Dana, restarted Node.js without running the SQL scripts again,
and `GET /api/profiles/4` returned the same ID, email and `created_at`.

**Issue I resolved.** The time in `created_at` was different in the API and in the table. PostgreSQL showed 23:56, and
the API returned 17:56 UTC, but it was 18:56 UTC at that moment, so one hour was lost. The problem was in time zones.
PostgreSQL on my computer uses Asia/Almaty (UTC+5), and Node.js takes UTC+6 from Windows. A `TIMESTAMP` column does not
store a time zone, so the `pg` package decided that the time was in the zone of Node.js. I added `types.setTypeParser`
to `config/db.js`, and now the API returns `created_at` exactly as it is saved in the table.
