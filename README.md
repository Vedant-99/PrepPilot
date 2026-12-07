# PrepPilot
It is an interview-preparation web app for students and freshers.
It brings mock interview practice, resume checking, coding practice and a placement tracker into one place.

**Live Demo:** https://preppilot-bvl6.onrender.com/

> The demo runs on Rendor's free plan. The server sleeps when nobody uses it, so the first load can be slow.
Also, the database also **resets** on the free plan, so accounts and saved data can disappear.


## How this project is made ?
- I built the **HTML and CSS** myself, with help of AI. The AI helped to enhance the designs and code.
- The **backend and the JavaScript logic** were typed by me, step by step, with an AI guiding me through small tasks.
- I do not show fake AI scores anywhere. Where the app cannot measure something, it says so.

## Features
- **Sign up and login:** passwords are hashed, and a signed session cookie keeps you logged in.
- **Profile:** target role, study year and skills.
- **Dashboard:** a readiness gauge and a flight plan built from your real activity.
- **Mock interview room:** 39 technical, HR and DSA questions. You can listen to a question, answer by voice, then tick the key points you covered in a self-check. The score comes from your own ticks, not from AI.
- **Practice history:** every finished round is saved.
- **Resume check:** upload a PDF and see which skills are missing for your target role. It matches skills from a fixed list.
- **Placement tracker:** add companies and move each application through stages (wishlist, applied, interview, offer, rejected).
- **Coding practice:** links to coding websites and popular DSA sheets, plus a topic tracker where you tick the problems you have solved. The app does **not** run or check code.

## Tech stack

- **Frontend:** HTML, CSS, JavaScript (no framework)
- **Backend:** Python, FastAPI, Uvicorn
- **Database:** SQLite
- **Voice:** Browser Web Speech API (works in Chrome and Edge)
- **PDF reading:** pypdf
- **Hosting:** Render (free web service)

# Run it on your computer

You need Python 3.10 or newer.
1. Clone the project and open the folder:
    ```
    git clone <https://github.com/Vedant-99/PrepPilot>
    cd PrepPilot
    ````

2. Create and start a virtual  environment:
    ```
    python -m venv venv
    venv\Scripts\activate
    ```
    On macOS or Linux, use `source venv/bin/activate` for the second line.

3. Install the packages:
    ```
    pip install -r requirements.txt
    ```

4. Start the server from `backend` folder:
    ```
    cd backend
    uvicorn app:app --reload --port 5000
    ```

5. Open **http://127.0.0.1:5000** in your browser.

Always open the app through the FastAPI server (port 5000). The server also serves the pages, so opening the HTML files directly, or from another port, makes every `/api/...` request fail.

The database file (`preppilot.db`) is created automatically in the backend folder the first time app starts, and the question bank is filled at the same time.

## Credits

The coding practice page only **links to** sheets made by other people. All credit goes to their creators:

- Striver A2Z DSA Sheet by takeUforward.
-NeetCode 150 and Blind 75 listed on NeetCode.io


## Future ideas 

- A hosted database, so data is kept on the free plan.
- More questions and more coding topics.
- Reading scanned PDFs (OCR) in the resume scanner.

## Known limits
- The free hosting database resets, so data is not permanent on the live demo.
-Coding practice ticks are self reported, as app dosesn't know what you solved on other website.
-The resume check matches skills from a fixed list. It is not an AI review.

## Author
Vedant Agarwal . 5th semester CSE student