# CHECKFOX Skillcheck – Lead Routing Solution  
Author: Nourhene Mbarek  

## Overview  
This project implements a webhook-based lead routing service for CHECKFOX.

It:  
- Receives incoming leads via a single webhook URL  
- Validates leads based on customer rules  
- Transforms lead data using the provided customer attribute mapping  
- Forwards valid leads to a fake customer API  
- Rejects invalid leads with structured reasons  

---

## Validation Rules  
A lead is accepted only if:  
- Zipcode starts with **66**  
- Installation location is **Ein-/Zweifamilienhaus**  

---

## Technology Stack  
- Node.js  
- Express  
- Axios  
- ngrok (for public webhook exposure)  

---

## How It Works  

1) CHECKFOX sends a lead to the webhook  
2) The server validates zipcode + house ownership  
3) The server maps and normalizes attributes  
4) The transformed lead is forwarded to the Fake Customer API  
5) The response is returned to the caller  

---

## Setup  

```bash
npm install
node server.js
