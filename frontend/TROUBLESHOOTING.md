# Troubleshooting Blank Page Issue

If you're seeing a blank page at `localhost:1234`, follow these steps:

## Step 1: Check Browser Console
1. Open Developer Tools (F12)
2. Go to **Console** tab
3. Look for any red error messages
4. Copy and share any errors you see

## Step 2: Check Network Tab
1. In Developer Tools, go to **Network** tab
2. Refresh the page (F5)
3. Check if `index.html` loads (should be status 200)
4. Check if JavaScript files are loading
5. Look for any failed requests (red status codes)

## Step 3: Verify Parcel is Running
In your terminal where you ran `npm run dev`, you should see:
- "Server running at http://localhost:1234"
- No error messages

If you see errors, share them.

## Step 4: Clear Cache and Restart
1. Stop Parcel (Ctrl+C)
2. Delete `.parcel-cache` folder if it exists
3. Run `npm run dev` again
4. Hard refresh browser (Ctrl+Shift+R)

## Step 5: Test Simple React Component
If still blank, the issue might be with React mounting. Check the console for:
- "Uncaught SyntaxError"
- "Cannot find module"
- "React is not defined"

## Common Issues:

### Issue: "Cannot find module"
**Solution**: Make sure all imports have `.jsx` extensions

### Issue: "React is not defined"
**Solution**: Run `npm install` in frontend folder

### Issue: CORS errors
**Solution**: Make sure backend is running on port 4000

### Issue: Parcel not compiling
**Solution**: Check if Parcel is installed: `npm list parcel`


