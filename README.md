# 🌍 LinguaFlow — Azure Translator Dashboard

A modern, professional MVP web dashboard for real-time text translation using Microsoft Azure Translator (v3.0).

Built with a clean SaaS-style UI, smooth animations, and dynamic user interactions.

---

## ✨ Features

* 🔐 Secure input fields for Azure API Key & Region
* 🌐 Real-time text translation using Azure Translator API
* 🎯 Wide range of supported languages
* ⚡ Dynamic UI with loading, error, and result states
* 📊 Live statistics (characters, words, detected language, confidence)
* 📋 Copy-to-clipboard functionality
* 🎨 Modern dark-themed dashboard (SaaS-inspired UI)
* 📱 Fully responsive design

---

## 🖥️ Demo UI Highlights

* Clean card-based layout
* Smooth animations and transitions
* Loading indicators and feedback states
* Professional typography and spacing

---

## 🏗️ Tech Stack

* **Frontend:** HTML, CSS, Vanilla JavaScript
* **API:** Microsoft Azure Translator (v3.0)
* **Design:** Custom CSS (no frameworks)

---

## 📁 Project Structure

```
LinguaFlow/
│
├── index.html     # Main UI structure
├── style.css      # Styling (modern dashboard UI)
└── script.js      # Logic + API integration
```

---

## 🚀 Getting Started

### 1. Clone the repository

```
git clone https://github.com/your-username/linguaflow.git
cd linguaflow
```

### 2. Open the project

Simply open `index.html` in your browser.

---

## 🔑 Azure Setup

1. Go to Microsoft Azure Portal

2. Create a **Translator Resource**

3. Copy:

   * API Key
   * Region (e.g. `eastus`, `centralindia`)

4. Paste them into the dashboard

---

## ⚙️ How It Works

1. Enter your Azure API credentials
2. Input the text you want to translate
3. Select the target language
4. Click **Translate**
5. View instant results with metadata

---

## 🧠 Architecture (MVP)

```
Frontend (HTML/CSS/JS)
        ↓
Azure Translator API
```

> ⚠️ Note: This is a frontend-only MVP. API keys are exposed in the browser.

---

## ⚠️ Limitations (MVP Scope)

* No backend (API key is not secured)
* No user authentication
* No translation history
* Limited error handling

---

## 🔮 Future Improvements

* 🔐 Backend integration (Node.js / Azure Functions)
* 👤 User authentication & saved API keys
* 📜 Translation history
* 🎤 Speech-to-text translation
* 📄 Document translation (PDF support)
* 🤖 AI-powered summarization

---

## 📸 Screenshots

<img width="1918" height="904" alt="image" src="https://github.com/user-attachments/assets/85062f70-5f2a-4a99-9567-2009b9386715" />

---

## 📌 Use Cases

* Developers testing Azure Translator quickly
* Students building NLP/AI projects
* Hackathon MVP demonstration
* Lightweight translation tool

---

## 👨‍💻 Author

**Aryan Kushwaha**
B.Tech CSE (AI/ML)

---

## 📄 License

This project is open-source and available under the MIT License.

---

## ⭐ Contribute

Feel free to fork, improve UI/UX, or add backend support!

---

## 💡 One-line Pitch

> A sleek, real-time Azure Translator dashboard with a modern SaaS UI — built as a fast, functional MVP.
