# Admin Login Instructions

To log in as the super admin, follow these steps:

1. Go to the login page
2. Select the "Admin/Examiner" tab
3. For the Email field, enter: **super_admin@excellenta.co.ke**
   - Note: The system uses this to determine your role. Even though your actual email is "admin@excellenta.co.ke", you need to include "super" in the identifier to log in as SUPER_ADMIN
4. Enter the password: **admin123**
5. Make sure "Email Address" is selected as the login method
6. Click "Sign In"

## Alternative Solution

If you want to log in with "admin@excellenta.co.ke" directly, we need to modify the login page code to fix the role mapping logic. The current code tries to guess your role based on keywords in the email.

To fix this permanently, we should modify the `loginPage.tsx` file to change how it determines roles.
