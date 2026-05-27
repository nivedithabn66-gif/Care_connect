# 🏥 CareConnect – Hybrid Hospital Locator and Healthcare Resource Management System

## 📌 Project Description

CareConnect is a database-driven healthcare management system designed to help patients locate nearby hospitals based on their live location.

The system provides real-time hospital availability information including:

- General beds  
- ICU beds  
- Oxygen beds  
- Emergency services  

It uses a hybrid model where hospital data is fetched from both:

- Existing database records  
- Live location-based APIs  

Newly discovered hospitals are automatically stored in the database for future use.

Patients can search for nearby hospitals, view available facilities, navigate to selected hospitals, and book appointments online. Hospital administrators can update bed availability, manage appointments, accept or reject booking requests, and notify patients of appointment status.

The project integrates geolocation, live map visualization, appointment scheduling, and database synchronization to improve healthcare accessibility and resource management.

---

## 🚑 Features

### 👨‍⚕️ Patient Features
- Find nearby hospitals using live location  
- View real-time hospital availability  
- Navigate using interactive maps  
- Book online appointments  

### 🏥 Admin Features
- Update hospital bed availability (ICU, general, oxygen)  
- Manage hospital records  
- Accept or reject appointments  
- Notify patients about booking status  

---

## 🧠 System Highlights

- Hybrid data model (Database + Live API integration)  
- Geolocation-based hospital discovery  
- Interactive map visualization using Leaflet  
- Automatic hospital data synchronization  
- Real-time appointment management system  

---

## 🛠️ Tech Stack

### Frontend
- React.js  
- React Leaflet  

### Backend
- Flask (Python)  
- Flask-CORS  

### Database
- MySQL  
- MySQL Connector  

### APIs & Tools
- OpenStreetMap API  
- Overpass API  

### Development Tools
- Visual Studio Code  
- Google Chrome  

---

## ⚙️ Hardware Requirements

- Processor: Intel Core i3 or above  
- RAM: Minimum 4 GB  
- Hard Disk: 20 GB free space  
- Internet Connection  
- Laptop/Desktop System  

---

## 💻 Software Requirements

- Operating System: Windows 10/11  
- Frontend: React.js  
- Backend: Flask (Python)  
- Database: MySQL  
- IDE: Visual Studio Code,Antigravity  
- Browser: Google Chrome  
- APIs: OpenStreetMap / Overpass API  
- Libraries: Leaflet, React Leaflet, Flask-CORS, MySQL Connector  

---

## 📂 Project Structure
careconnect
│
├── frontend/ # React application
├── backend/ # Flask backend APIs
├── database/ # MySQL scripts
├── static/ # CSS, images, assets
├── templates/ # HTML templates (if used)
├── app.py # Main backend file
├── requirements.txt # Python dependencies
└── README.md🔮

Future Enhancements
AI-based hospital recommendation system
Real-time ambulance tracking system
Emergency SOS alerts
Mobile application version
Voice-based hospital search

👨‍💻 Author
Niveditha B N

📄 License

This project is developed for educational purposes.
