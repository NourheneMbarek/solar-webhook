const express = require("express");
const axios = require("axios");

const app = express();
app.use(express.json({ limit: "5mb" }));

const PORT = 3000;

// Health check
app.get("/", (req, res) => {
  res.send("OK - Webhook server running");
});

// Webhook endpoint

const customerAttributeMapping = {
  solar_offer_type: ["Beides interessant", "Mieten", "Kaufen"],
  solar_power_storage: ["Ja", "Nein", "Noch nicht sicher"],
  solar_property_type: [
    "Einfamilienhaus",
    "Zweifamilienhaus",
    "Mehrfamilienhaus",
    "Firmengebäude",
    "Freilandfläche",
    "Garage",
    "Carport",
    "Scheune/Landwirtschaft",
    "Lagerhalle",
    "Industrie"
  ],
  solar_roof_age: [
    "Erst in Planung",
    "Gerade erst gebaut",
    "Jünger als 30 Jahre",
    "Älter als 30 Jahre"
  ],
  solar_roof_type: [
    "Andere",
    "Flachdach",
    "Kaffeemühlenhaus",
    "Krüppelwalmdach",
    "Mansardendach",
    "Pultdach",
    "Satteldach",
    "Versetztes Pultdach",
    "Walmdach",
    "Winkelwalmdach",
    "Zwerchdach"
  ],
  solar_usage: [
    "Eigenverbrauch",
    "Netzeinspeisung",
    "Netzeinspeisung und Eigenverbrauch"
  ]
};

function mapIfAllowed(key, value) {
  if (!value) return null;
  const allowed = customerAttributeMapping[key];
  if (!allowed) return null;
  return allowed.includes(value) ? value : null;
}

app.post("/webhook", async (req, res) => {
  try {
    const lead = req.body;

    console.log("Lead received");
    console.log(JSON.stringify(lead, null, 2));

    
    const zipcode = lead.zipcode || "";
    const installPlace =
      lead.questions?.["Wo möchten Sie die Solaranlage installieren?"] || "";

    if (!zipcode.startsWith("")) {
      console.log("Rejected: zipcode not 66xxx");
      return res.json({ status: "rejected", reason: "zipcode_not_66xxx" });
    }

    if (!installPlace.includes("Ein-/Zweifamilienhaus")) {
      console.log("Rejected: not a house owner");
      return res.json({ status: "rejected", reason: "not_house_owner" });
    }

   
    const roofType = lead.questions?.["Welche Dachform haben Sie auf Ihrem Haus?"];
    const usageRaw = lead.questions?.["Wie möchten Sie den Solarstrom nutzen?"];
    const roofAgeRaw = lead.questions?.["Wie alt ist Ihr Dach?"];
    const storageRaw =
      lead.questions?.["Sind Sie auch an einem Stromspeicher interessiert?"];
    const offerRaw =
      lead.questions?.["Möchten Sie grundsätzlich lieber kaufen oder mieten?"];

    const usageMap = {
      Beides: "Netzeinspeisung und Eigenverbrauch"
    };

    const roofAgeMap = {
      "nach 1990": "Jünger als 30 Jahre"
    };

    const propertyTypeMap = {
      "Ein-/Zweifamilienhaus": "Einfamilienhaus"
    };

   
    const leadAttributes = {
      solar_roof_type: mapIfAllowed("solar_roof_type", roofType),
      solar_usage: mapIfAllowed("solar_usage", usageMap[usageRaw] || usageRaw),
      solar_roof_age: mapIfAllowed("solar_roof_age", roofAgeMap[roofAgeRaw]),
      solar_power_storage: mapIfAllowed("solar_power_storage", storageRaw),
      solar_offer_type: mapIfAllowed("solar_offer_type", offerRaw),
      solar_property_type: mapIfAllowed(
        "solar_property_type",
        propertyTypeMap[installPlace]
      ),
      source: "checkfox"
    };

    // Remove null values
    Object.keys(leadAttributes).forEach(
      key => leadAttributes[key] === null && delete leadAttributes[key]
    );

   
    const transformed = {
      lead: {
        first_name: lead.first_name || "",
        last_name: lead.last_name || "",
        email: lead.email || "",
        phone: lead.phone?.replace(/\s+/g, "") || "",
        street: lead.street || "",
        housenumber: "",
        postcode: lead.zipcode || "",
        city: lead.city || "",
        country: "de"
      },
      product: {
        name: "solar"
      },
      lead_attributes: leadAttributes,
      meta_attributes: {
        unique_id: String(lead.created_at),
        landingpage_url: "https://checkfox.fake",
        utm_source: "checkfox"
      }
    };

    console.log("Forwarding transformed lead to fake customer...");
    console.log(JSON.stringify(transformed, null, 2));

    
    const response = await axios.post(
      "https://contactapi.static.fyi/lead/receive/fake/mbarek/",
      transformed,
      {
        headers: {
          Authorization: "Bearer FakeCustomerToken",
          "Content-Type": "application/json"
        }
      }
    );

    console.log("Customer API response:", response.data);

    res.json({
      status: "accepted",
      forwarded: true,
      customer_response: response.data
    });

  } catch (err) {
    console.error("Error forwarding lead:", err.response?.data || err.message);
    res.status(500).json({ error: "forwarding_failed" });
  }
});


app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});