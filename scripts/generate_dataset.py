"""
scripts/generate_dataset.py
Generates the 12 synthetic case documents for "The Blackwood Heist" as PDFs
and compiles the corresponding ground-truth answer_key.json.
"""

import json
from pathlib import Path
import pymupdf

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
RAW_DIR = DATA_DIR / "raw"
ANSWER_KEY_PATH = DATA_DIR / "answer_key.json"

DOCUMENTS = [
    {
        "doc_id": "DOC-01",
        "filename": "DOC-01_incident_report.pdf",
        "title": "METROPOLITAN POLICE DEPARTMENT - INCIDENT DOSSIER",
        "pages": [
            """CASE DOSSIER: MET-2024-8841
INCIDENT CLASSIFICATION: Grand Larceny / Art Theft
LOCATION: Blackwood Gallery, 440 Madison Ave, New York, NY
REPORTING DATE: October 31, 2024
INVESTIGATING OFFICER: Detective S. Alvarez (Shield #4109)

EXECUTIVE SUMMARY:
On October 22, 2024, at approximately 23:15 hours, gallery management reported the theft of the historic Blackwood sapphire from the climate-controlled subterranean display chamber. The stolen artifact is valued at an estimated $1,200,000 USD.

PERSONS OF INTEREST & WITNESSES:
1. Arthur Finch - Chief Curator of Blackwood Gallery. Maintained primary administrative custody of the display registry. Finch initially met with private dealer Elena Rostova on October 10, 2024 regarding appraisal protocols.
2. Marcus Vance - Head of Gallery Security (Badge #772). Oversaw electronic access surveillance and patrol shifts during the incident window.
3. Elena Rostova - International art dealer and private collector based in Zurich. Traveled to New York during mid-October.

PRELIMINARY FINDINGS:
Physical perimeter security showed no sign of forced entry. Digital access control indicates an internal bypass of the secondary vault lock between 22:30 and 22:45 on October 22, 2024. All personnel interviews and subpoenaed records have been indexed into this investigation docket."""
        ]
    },
    {
        "doc_id": "DOC-02",
        "filename": "DOC-02_interview_finch.pdf",
        "title": "INVESTIGATIVE INTERVIEW TRANSCRIPT: ARTHUR FINCH",
        "pages": [
            """METROPOLITAN POLICE DEPARTMENT
OFFICIAL RECORD OF WITNESS INTERVIEW
CASE REF: MET-2024-8841
DATE OF INTERVIEW: October 31, 2024
WITNESS: Arthur Finch
POSITION: Chief Curator, Blackwood Gallery
REGISTERED PHONE: +1-555-0143
INTERVIEWING OFFICER: Det. S. Alvarez

[TRANSCRIPT EXCERPT - 10:15 AM]

DET. ALVAREZ: Mr. Finch, can you outline your interactions with private collectors prior to the theft?
ARTHUR FINCH: I handle institutional acquisitions. On October 10, 2024, I held an initial exhibition review at Blackwood Gallery regarding provenance validation.

DET. ALVAREZ: Specifically, what was your relationship with Elena Rostova?
ARTHUR FINCH: I have never spoken with or contacted Elena Rostova prior to or following the incident. Any suggestion that we coordinated or exchanged private communications regarding the sapphire is completely false.

DET. ALVAREZ: What about financial disbursements authorized on October 19, 2024?
ARTHUR FINCH: That was a routine administrative escrow transaction through First Heritage Bank for seasonal conservation supplies.

DET. ALVAREZ: Where were you on the night of October 22, 2024?
ARTHUR FINCH: I left the gallery premises at 18:00 sharp and remained at my private residence in Brooklyn all evening."""
        ]
    },
    {
        "doc_id": "DOC-03",
        "filename": "DOC-03_interview_vance.pdf",
        "title": "INVESTIGATIVE INTERVIEW TRANSCRIPT: MARCUS VANCE",
        "pages": [
            """METROPOLITAN POLICE DEPARTMENT
OFFICIAL RECORD OF WITNESS INTERVIEW
CASE REF: MET-2024-8841
DATE OF INTERVIEW: October 31, 2024
WITNESS: Marcus Vance
POSITION: Head of Security, Blackwood Gallery (Badge #772)
INTERVIEWING OFFICER: Det. S. Alvarez

[TRANSCRIPT EXCERPT - 13:40 PM]

DET. ALVAREZ: Mr. Vance, describe your movements during the evening of October 22, 2024.
MARCUS VANCE: I was on shift overseeing the evening guard rotation. At approximately 22:00, I conducted my standard visual inspection of the ground floor reception and atrium.

DET. ALVAREZ: Between 22:15 and 22:45, where were you stationed?
MARCUS VANCE: I was conducting the perimeter security patrol on the second floor gallery from 22:15 to 22:45. I did not enter the basement level or approach the vault corridor at any point during that half-hour window.

DET. ALVAREZ: Who had access to the master electronic keycards for Basement Vault B2?
MARCUS VANCE: Only myself and the senior operations director hold unrestricted clearance cards. My keycard stayed clipped to my tactical belt all night.

DET. ALVAREZ: Did any alarm trip on the second floor?
MARCUS VANCE: None. Everything appeared completely orderly until the relief guard discovered the open display case at 23:10."""
        ]
    },
    {
        "doc_id": "DOC-04",
        "filename": "DOC-04_interview_rostova.pdf",
        "title": "RECORD OF COUNSEL STATEMENT: ELENA ROSTOVA",
        "pages": [
            """INTERNATIONAL LEGAL ATTACHÉ STATEMENT
CASE DOCKET: MET-2024-8841-INT
DATE: October 31, 2024
SUBJECT: Elena Rostova
OCCUPATION: Antiquities Consultant, Rostova Fine Arts (Zurich)
CONTACT NUMBER: +1-555-0198
COUNSEL OF RECORD: Me. Jean-Luc Meyer, Avocat, Zurich

STATEMENT DETAILS:
Counsel submits the following formal deposition on behalf of Madame Elena Rostova regarding queries posed by the New York Metropolitan Police Department:

1. Madame Rostova was present in the United States on a cultural visa during mid-October 2024 to inspect Renaissance artifacts across public and private collections.
2. Madame Rostova confirms visiting several Manhattan galleries, including an introductory tour of Blackwood Gallery on October 10, 2024.
3. Following the conclusion of her professional consultations in New York, Madame Rostova made travel arrangements to return home to Switzerland.
4. Madame Rostova denies any knowledge of or participation in the disappearance of the Blackwood sapphire. Any financial transactions conducted through Swiss financial institutions represent legitimate acquisitions and consulting remuneration."""
        ]
    },
    {
        "doc_id": "DOC-05",
        "filename": "DOC-05_telecom_records.pdf",
        "title": "METROCOM WIRELESS - SUBPOENA COMPLIANCE CALL RECORDS",
        "pages": [
            """METROCOM WIRELESS COMMUNICATIONS
COURT ORDER SUBPOENA COMPLIANCE RECORD
CASE REF: MET-2024-8841-SUB
DATE OF EXTRACTION: October 29, 2024
MONITORED TARGET LINES:
Target A: +1-555-0143 (Subscriber: Arthur Finch)
Target B: +1-555-0198 (Subscriber: Elena Rostova)

CALL DETAIL LOGS (OCTOBER 10, 2024 - OCTOBER 25, 2024):

- Timestamp: 2024-10-14 14:22:05 EDT | Call Type: Voice (VoLTE)
  Outgoing call from +1-555-0143 (Arthur Finch) to +1-555-0198 (Elena Rostova) duration 08m 12s.
  Originating Cell Tower: Manhattan Sector 12-B | Terminating: Midtown Roaming Node 4.

- Timestamp: 2024-10-17 19:45:10 EDT | Call Type: Voice (VoLTE)
  Incoming call to +1-555-0143 (Arthur Finch) from +1-555-0198 (Elena Rostova) duration 04m 33s.

- Timestamp: 2024-10-19 11:02:18 EDT | Call Type: SMS
  Message from +1-555-0143 to +1-555-0198: "Documentation submitted as agreed. Confirmation pending."

- Timestamp: 2024-10-21 21:14:40 EDT | Call Type: Voice (VoLTE)
  Outgoing call from +1-555-0143 to +1-555-0198 duration 02m 05s."""
        ]
    },
    {
        "doc_id": "DOC-06",
        "filename": "DOC-06_badge_access_log.pdf",
        "title": "BLACKWOOD GALLERY - SECURITY AUDIT ACCESS LOG",
        "pages": [
            """BLACKWOOD GALLERY SECURITY DIVISION
ELECTRONIC KEYCARD ACCESS EVENT AUDIT LOG
SYSTEM: SECU-ACCESS 4.0
LOCATION: 440 Madison Ave, New York, NY
INCIDENT NIGHT LOG: OCTOBER 22, 2024

READER EVENTS [21:00:00 - 23:30:00]:
21:12:04 | Reader #01 [Main Atrium Entrance] | Badge #104 (J. Miller) | ACCESS GRANTED
21:58:30 | Reader #02 [Staff Breakroom] | Badge #772 (Marcus Vance) | ACCESS GRANTED
22:14:02 | Reader #03 [Level 2 Gallery West] | Badge #772 (Marcus Vance) | ACCESS GRANTED
22:31:14 | Card Reader #04 [Basement Vault B2] authorized access for Badge #772 (Marcus Vance) at 22:31:14.
22:34:55 | Reader #04 [Basement Vault B2] | Badge #772 (Marcus Vance) | EXIT RECORDED
22:46:10 | Reader #03 [Level 2 Gallery West] | Badge #772 (Marcus Vance) | ACCESS GRANTED
23:10:45 | Reader #04 [Basement Vault B2] | Badge #205 (D. Higgins) | ACCESS GRANTED (ALARM TRIGGERED)

AUDIT VERIFICATION:
System logs are cryptographically hashed and tamper-evident. Badge #772 physical keycard was present at Reader #04 at 22:31:14."""
        ]
    },
    {
        "doc_id": "DOC-07",
        "filename": "DOC-07_wire_transfer_memo.pdf",
        "title": "FIRST HERITAGE BANK - ESCROW AUTHORIZATION MEMO",
        "pages": [
            """FIRST HERITAGE COMMERCIAL BANK
COMMERCIAL DISBURSEMENT & ESCROW AUTHORIZATION MEMORANDUM
DATE: October 19, 2024
ACCOUNT HOLDER: Blackwood Gallery Acquisition Trust
ACCOUNT REF: #883-99410-22
AUTHORIZING OFFICER: Arthur Finch (Curatorial Director)

PAYMENT INSTRUCTIONS:
Beneficiary: Alpine Custody & Escrow Services
Routing Code: CH-ALPES-882
Reference: Antiquity Preservation Escrow #9928

TRANSACTION DETAILS:
Authorized Purpose: Conservation guarantee and collateral deposit.
Base Escrow Amount: $45,000.00
Wire Processing Fee: $45.00
Total authorized escrow disbursement amount: $45,000 USD.

AUTHENTICATION:
Signature: Arthur Finch (Electronic Authorization Token #AF-9921)
Status: Cleared and transmitted to correspondent banking facility."""
        ]
    },
    {
        "doc_id": "DOC-08",
        "filename": "DOC-08_bank_deposit_slip.pdf",
        "title": "BANQUE PRIVEE ALPINE - DEPOSIT CONFIRMATION SLIP",
        "pages": [
            """BANQUE PRIVEE ALPINE - GENEVE
AVIS DE CREDIT / DEPOSIT CONFIRMATION SLIP
DATE DE VALEUR: October 28, 2024
DOSSIER BANCAIRE: CH-7740-991-ALP

TITULAIRE DU COMPTE (ACCOUNT BENEFICIARY):
Blackwood Holdings LLC
Postfach 4410, 8022 Zurich, Switzerland

TRANSACTION CONFIRMATION:
Incoming international wire transfer reference #WT-99410-ALP.
Originating Institution: First Heritage Commercial Bank NY.
Deposit credited to Blackwood Holdings LLC in the amount of $75,000 USD.
Available balance updated accordingly.

AUTHORIZED BANK OFFICER:
M. Henri Castiglione
Banque Privée Alpine, Succursale de Genève"""
        ]
    },
    {
        "doc_id": "DOC-09",
        "filename": "DOC-09_flight_receipt.pdf",
        "title": "LUFTHANSA AIRLINES - PASSENGER E-TICKET ITINERARY",
        "pages": [
            """LUFTHANSA GERMAN AIRLINES
ELECTRONIC PASSENGER TICKET & BOOKING CONFIRMATION
BOOKING REFERENCE: LH-8842-XR
DATE OF ISSUANCE: October 20, 2024

PASSENGER NAME: ROSTOVA / ELENA MS
FREQUENT TRAVELER: LH-M&M-9914420

ITINERARY:
Flight: LH-402
Carrier: Lufthansa Airlines
Origin: New York John F. Kennedy International Airport (JFK)
Destination: Zurich Airport (ZRH)
Cabin: Business Class (Seat 3A)
Schedule: Flight LH-402 departure scheduled for October 24, 2024 from JFK Terminal 4.
Scheduled Departure Time: 21:40 EDT
Scheduled Arrival Time: 11:25 CEST (+1 day)

PAYMENT RECEIPT:
Total Fare Paid: $3,850.00 USD
Payment Method: Visa ending in 4491"""
        ]
    },
    {
        "doc_id": "DOC-10",
        "filename": "DOC-10_customs_entry_log.pdf",
        "title": "SWISS BORDER GUARD - AIRPORT ENTRY LOG",
        "pages": [
            """SCHWEIZERISCHE EIDGENOSSENSCHAFT
FEDERAL BORDER GUARD ADMINISTRATION - BUNDESAMT FUR ZOLL (BAZG)
ENTRY DECLARATION & IMMIGRATION RECORD
PORT OF ENTRY: Zurich Airport (ZRH)
DOCKET NUMBER: ZRH-2024-IMM-8819

RECORD OF ARRIVAL:
Passport: CH-P-8831940
Holder: Elena Rostova
Citizenship: Switzerland
Flight of Arrival: LH-402 (Inbound from JFK)

BORDER CONTROL DETAILS:
Timestamp: October 26, 2024 07:14 CEST
Primary Inspection Officer: K. Widmer (Station 04)
Border Verification Entry:
Passenger Elena Rostova cleared border control on October 25, 2024 with boarding pass stamped departure date October 25, 2024.
Declared Items: Personal luggage, catalogs, zero commercial goods declared.
Admissibility: Granted entry without restriction."""
        ]
    },
    {
        "doc_id": "DOC-11",
        "filename": "DOC-11_gallery_roster.pdf",
        "title": "BLACKWOOD GALLERY - ROSTER & DUTY ASSIGNMENTS",
        "pages": [
            """BLACKWOOD GALLERY OPERATIONS
MONTHLY STAFF SCHEDULE & DUTY ASSIGNMENTS - OCTOBER 2024
SUPERVISING MANAGER: Arthur Finch

NOTABLE SCHEDULED EVENTS:
- October 10, 2024: VIP Reception & Special Collection Preview.
  Lead Host: Arthur Finch. Guest Antiquities Consultant: Elena Rostova.

- October 16, 2024: Quarterly Vault & Infrastructure Security Audit.
  Inspection Lead: Marcus Vance (Head of Security). All electronic sensors, cameras, and biometric locks certified functional.

- October 22, 2024: Night Watch Security Deployment (20:00 - 04:00).
  Shift Supervisor: Marcus Vance (Badge #772).
  Patrol Officer: J. Miller (Floor 1).
  Relief Officer: D. Higgins (Floors 2 & Sub-level Vault)."""
        ]
    },
    {
        "doc_id": "DOC-12",
        "filename": "DOC-12_shipping_manifest.pdf",
        "title": "TRANS-ATLANTIC ART LOGISTICS - COURIER MANIFEST",
        "pages": [
            """TRANS-ATLANTIC ART & HERITAGE COURIERS
SECURE LOGISTICS SHIPMENT MANIFEST
WAYBILL NUMBER: TA-8820-9941
SHIPPING DATE: October 23, 2024

CONSIGNOR:
Blackwood Gallery
440 Madison Ave, New York, NY
Authorized Contact: Arthur Finch

CONSIGNEE:
Alpine Custody Vaults
Bahnhofstrasse 12, Zurich, Switzerland
Attention: Elena Rostova

CARGO SPECIFICATION:
Crate ID: CR-091
Declared Contents: Exhibition replicas and archival catalog folios.
Weight: 14.5 kg
Declared Customs Value: $12,500 USD
Security Seal Number: SEAL-NY-883120 (Intact upon dispatch)

COURIER CLEARANCE:
Received by Trans-Atlantic Dispatch Hub JFK on October 23, 2024 at 09:30 EDT."""
        ]
    }
]

# Ground Truth Answer Key
ANSWER_KEY_DATA = {
    "entities": [
        {
            "entity_id": "ENT-01",
            "type": "person",
            "value": "Arthur Finch",
            "citations": [
                {"doc_id": "DOC-01", "page": 1, "quote": "Arthur Finch - Chief Curator of Blackwood Gallery."},
                {"doc_id": "DOC-02", "page": 1, "quote": "WITNESS: Arthur Finch"},
                {"doc_id": "DOC-05", "page": 1, "quote": "Target A: +1-555-0143 (Subscriber: Arthur Finch)"},
                {"doc_id": "DOC-07", "page": 1, "quote": "AUTHORIZING OFFICER: Arthur Finch (Curatorial Director)"},
                {"doc_id": "DOC-11", "page": 1, "quote": "SUPERVISING MANAGER: Arthur Finch"}
            ]
        },
        {
            "entity_id": "ENT-02",
            "type": "person",
            "value": "Elena Rostova",
            "citations": [
                {"doc_id": "DOC-01", "page": 1, "quote": "Elena Rostova - International art dealer and private collector based in Zurich."},
                {"doc_id": "DOC-04", "page": 1, "quote": "SUBJECT: Elena Rostova"},
                {"doc_id": "DOC-05", "page": 1, "quote": "Target B: +1-555-0198 (Subscriber: Elena Rostova)"},
                {"doc_id": "DOC-09", "page": 1, "quote": "PASSENGER NAME: ROSTOVA / ELENA MS"},
                {"doc_id": "DOC-10", "page": 1, "quote": "Holder: Elena Rostova"}
            ]
        },
        {
            "entity_id": "ENT-03",
            "type": "person",
            "value": "Marcus Vance",
            "citations": [
                {"doc_id": "DOC-01", "page": 1, "quote": "Marcus Vance - Head of Gallery Security (Badge #772)."},
                {"doc_id": "DOC-03", "page": 1, "quote": "WITNESS: Marcus Vance"},
                {"doc_id": "DOC-06", "page": 1, "quote": "Badge #772 (Marcus Vance)"},
                {"doc_id": "DOC-11", "page": 1, "quote": "Inspection Lead: Marcus Vance (Head of Security)."}
            ]
        },
        {
            "entity_id": "ENT-04",
            "type": "phone",
            "value": "+1-555-0143",
            "citations": [
                {"doc_id": "DOC-02", "page": 1, "quote": "REGISTERED PHONE: +1-555-0143"},
                {"doc_id": "DOC-05", "page": 1, "quote": "Target A: +1-555-0143 (Subscriber: Arthur Finch)"}
            ]
        },
        {
            "entity_id": "ENT-05",
            "type": "phone",
            "value": "+1-555-0198",
            "citations": [
                {"doc_id": "DOC-04", "page": 1, "quote": "CONTACT NUMBER: +1-555-0198"},
                {"doc_id": "DOC-05", "page": 1, "quote": "Target B: +1-555-0198 (Subscriber: Elena Rostova)"}
            ]
        },
        {
            "entity_id": "ENT-06",
            "type": "org",
            "value": "Blackwood Gallery",
            "citations": [
                {"doc_id": "DOC-01", "page": 1, "quote": "LOCATION: Blackwood Gallery, 440 Madison Ave, New York, NY"},
                {"doc_id": "DOC-06", "page": 1, "quote": "BLACKWOOD GALLERY SECURITY DIVISION"},
                {"doc_id": "DOC-11", "page": 1, "quote": "BLACKWOOD GALLERY OPERATIONS"}
            ]
        },
        {
            "entity_id": "ENT-07",
            "type": "amount",
            "value": "$45,000 USD",
            "citations": [
                {"doc_id": "DOC-07", "page": 1, "quote": "Total authorized escrow disbursement amount: $45,000 USD."}
            ]
        },
        {
            "entity_id": "ENT-08",
            "type": "amount",
            "value": "$75,000 USD",
            "citations": [
                {"doc_id": "DOC-08", "page": 1, "quote": "Deposit credited to Blackwood Holdings LLC in the amount of $75,000 USD."}
            ]
        }
    ],
    "events": [
        {
            "event_id": "EVT-01",
            "date": "2024-10-10",
            "description": "Arthur Finch meets Elena Rostova at Blackwood Gallery to discuss appraisal and provenance.",
            "entity_ids": ["ENT-01", "ENT-02", "ENT-06"],
            "citations": [
                {"doc_id": "DOC-01", "page": 1, "quote": "Finch initially met with private dealer Elena Rostova on October 10, 2024 regarding appraisal protocols."},
                {"doc_id": "DOC-11", "page": 1, "quote": "October 10, 2024: VIP Reception & Special Collection Preview."}
            ]
        },
        {
            "event_id": "EVT-02",
            "date": "2024-10-14",
            "description": "Arthur Finch places an 8-minute phone call to Elena Rostova.",
            "entity_ids": ["ENT-01", "ENT-02", "ENT-04", "ENT-05"],
            "citations": [
                {"doc_id": "DOC-05", "page": 1, "quote": "Outgoing call from +1-555-0143 (Arthur Finch) to +1-555-0198 (Elena Rostova) duration 08m 12s."}
            ]
        },
        {
            "event_id": "EVT-03",
            "date": "2024-10-16",
            "description": "Marcus Vance leads quarterly vault and security infrastructure audit at Blackwood Gallery.",
            "entity_ids": ["ENT-03", "ENT-06"],
            "citations": [
                {"doc_id": "DOC-11", "page": 1, "quote": "October 16, 2024: Quarterly Vault & Infrastructure Security Audit."}
            ]
        },
        {
            "event_id": "EVT-04",
            "date": "2024-10-19",
            "description": "Arthur Finch submits escrow wire authorization memo through First Heritage Bank.",
            "entity_ids": ["ENT-01", "ENT-06", "ENT-07"],
            "citations": [
                {"doc_id": "DOC-07", "page": 1, "quote": "DATE: October 19, 2024"},
                {"doc_id": "DOC-07", "page": 1, "quote": "Total authorized escrow disbursement amount: $45,000 USD."}
            ]
        },
        {
            "event_id": "EVT-05",
            "date": "2024-10-22",
            "description": "Blackwood sapphire is stolen from the gallery basement display vault.",
            "entity_ids": ["ENT-01", "ENT-03", "ENT-06"],
            "citations": [
                {"doc_id": "DOC-01", "page": 1, "quote": "On October 22, 2024, at approximately 23:15 hours, gallery management reported the theft of the historic Blackwood sapphire from the climate-controlled subterranean display chamber."}
            ]
        },
        {
            "event_id": "EVT-06",
            "date": "2024-10-24",
            "description": "Elena Rostova scheduled to depart JFK for Zurich on flight LH-402.",
            "entity_ids": ["ENT-02"],
            "citations": [
                {"doc_id": "DOC-09", "page": 1, "quote": "Flight LH-402 departure scheduled for October 24, 2024 from JFK Terminal 4."}
            ]
        },
        {
            "event_id": "EVT-07",
            "date": "2024-10-25",
            "description": "Elena Rostova departs JFK and clears customs at Zurich Airport.",
            "entity_ids": ["ENT-02"],
            "citations": [
                {"doc_id": "DOC-10", "page": 1, "quote": "Passenger Elena Rostova cleared border control on October 25, 2024 with boarding pass stamped departure date October 25, 2024."}
            ]
        },
        {
            "event_id": "EVT-08",
            "date": "2024-10-28",
            "description": "Deposit of $75,000 USD credited to Blackwood Holdings LLC account in Geneva.",
            "entity_ids": ["ENT-08"],
            "citations": [
                {"doc_id": "DOC-08", "page": 1, "quote": "Deposit credited to Blackwood Holdings LLC in the amount of $75,000 USD."}
            ]
        },
        {
            "event_id": "EVT-09",
            "date": "2024-10-31",
            "description": "Detective Alvarez conducts formal witness interviews and files investigative dossier.",
            "entity_ids": ["ENT-01", "ENT-02", "ENT-03", "ENT-06"],
            "citations": [
                {"doc_id": "DOC-01", "page": 1, "quote": "REPORTING DATE: October 31, 2024"},
                {"doc_id": "DOC-02", "page": 1, "quote": "DATE OF INTERVIEW: October 31, 2024"},
                {"doc_id": "DOC-03", "page": 1, "quote": "DATE OF INTERVIEW: October 31, 2024"}
            ]
        }
    ],
    "contradictions": [
        {
            "contradiction_id": "CONTR-01",
            "type": "date",
            "statement_a": {
                "doc_id": "DOC-09",
                "page": 1,
                "quote": "Flight LH-402 departure scheduled for October 24, 2024 from JFK Terminal 4."
            },
            "statement_b": {
                "doc_id": "DOC-10",
                "page": 1,
                "quote": "Passenger Elena Rostova cleared border control on October 25, 2024 with boarding pass stamped departure date October 25, 2024."
            },
            "explanation": "DOC-09 indicates flight LH-402 departure was scheduled for October 24, 2024, whereas DOC-10 border control record establishes that Elena Rostova departed and arrived on October 25, 2024.",
            "verified": True
        },
        {
            "contradiction_id": "CONTR-02",
            "type": "alibi",
            "statement_a": {
                "doc_id": "DOC-03",
                "page": 1,
                "quote": "I was conducting the perimeter security patrol on the second floor gallery from 22:15 to 22:45."
            },
            "statement_b": {
                "doc_id": "DOC-06",
                "page": 1,
                "quote": "Card Reader #04 [Basement Vault B2] authorized access for Badge #772 (Marcus Vance) at 22:31:14."
            },
            "explanation": "Marcus Vance claimed under interview that he was continuously on the second floor gallery between 22:15 and 22:45, but electronic audit logs record him swiping into the basement vault at 22:31:14.",
            "verified": True
        },
        {
            "contradiction_id": "CONTR-03",
            "type": "amount",
            "statement_a": {
                "doc_id": "DOC-07",
                "page": 1,
                "quote": "Total authorized escrow disbursement amount: $45,000 USD."
            },
            "statement_b": {
                "doc_id": "DOC-08",
                "page": 1,
                "quote": "Deposit credited to Blackwood Holdings LLC in the amount of $75,000 USD."
            },
            "explanation": "The authorization memo in DOC-07 specifies an escrow amount of $45,000 USD, whereas the receiving deposit confirmation in DOC-08 records an incoming credit of $75,000 USD.",
            "verified": True
        },
        {
            "contradiction_id": "CONTR-04",
            "type": "other",
            "statement_a": {
                "doc_id": "DOC-02",
                "page": 1,
                "quote": "I have never spoken with or contacted Elena Rostova prior to or following the incident."
            },
            "statement_b": {
                "doc_id": "DOC-05",
                "page": 1,
                "quote": "Outgoing call from +1-555-0143 (Arthur Finch) to +1-555-0198 (Elena Rostova) duration 08m 12s."
            },
            "explanation": "Arthur Finch denies ever having spoken with or contacted Elena Rostova, directly contradicted by subpoenaed telecom logs showing an 8-minute call from Finch's number to Rostova's number on October 14, 2024.",
            "verified": True
        }
    ]
}


def generate_pdfs():
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    for doc_meta in DOCUMENTS:
        pdf_path = RAW_DIR / doc_meta["filename"]
        doc = pymupdf.open()
        for page_idx, page_content in enumerate(doc_meta["pages"]):
            # Standard A4 size: 595.3 x 841.9 pt
            page = doc.new_page(width=595, height=842)
            
            # Header bar
            page.draw_rect(pymupdf.Rect(40, 35, 555, 65), color=(0.15, 0.25, 0.45), fill=(0.15, 0.25, 0.45))
            page.insert_text(pymupdf.Point(50, 55), doc_meta["title"], fontsize=11, color=(1, 1, 1), fontname="helv")
            
            # Subheader info
            doc_info = f"Document ID: {doc_meta['doc_id']} | Page: {page_idx + 1} of {len(doc_meta['pages'])}"
            page.insert_text(pymupdf.Point(50, 80), doc_info, fontsize=9, color=(0.4, 0.4, 0.4), fontname="helv")
            page.draw_line(pymupdf.Point(40, 88), pymupdf.Point(555, 88), color=(0.8, 0.8, 0.8), width=1)
            
            # Main content text box
            content_rect = pymupdf.Rect(50, 100, 545, 780)
            page.insert_textbox(content_rect, page_content.strip(), fontsize=10, fontname="helv", lineheight=1.35)
            
            # Footer
            page.draw_line(pymupdf.Point(40, 805), pymupdf.Point(555, 805), color=(0.8, 0.8, 0.8), width=0.5)
            page.insert_text(pymupdf.Point(50, 820), "CONFIDENTIAL - LAW ENFORCEMENT & JUDICIAL INVESTIGATION ONLY", fontsize=8, color=(0.5, 0.5, 0.5), fontname="helv")
            page.insert_text(pymupdf.Point(500, 820), f"Page {page_idx + 1}", fontsize=8, color=(0.5, 0.5, 0.5), fontname="helv")
            
        doc.save(str(pdf_path))
        doc.close()
        print(f"Generated: {pdf_path.name}")


def generate_answer_key():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open(ANSWER_KEY_PATH, "w", encoding="utf-8") as f:
        json.dump(ANSWER_KEY_DATA, f, indent=2)
    print(f"Saved answer key: {ANSWER_KEY_PATH}")


if __name__ == "__main__":
    generate_pdfs()
    generate_answer_key()
