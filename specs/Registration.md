# Registration Sub Module

## Registration DB Connection
-Connect Postgres database to the application.
- If Registration table is not created, create one and make an entry of the user in the Postgres database.
- The fields in the Registration table are full name, email, course and location.
- Apply validation for all these fields.

## Registration UI changes
- Under the registration sub module which is opened by clicking Registration tab in the home page, two new fields should be added Course and Location which are user entry.
- Proper validations needs to be added for all the four fields: full name, email, course and location.
- A submit button should be added instead of Preview Registration which submits the registration data to the postgres database Registration table.