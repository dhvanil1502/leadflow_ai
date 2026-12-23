
import express from "express";
import prisma from "../database/db.js";

const router = express.Router();

// GET all contacts
router.get("/contacts", async (req, res) => {
    try {
        const contacts = await prisma.contact.findMany();

        res.status(200).json({
            success: true,
            contacts,
        });

    } catch (error) {
        console.error("Error fetching contacts:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch contacts",
        });
    }
});

// POST a new contact
router.post("/contacts", async (req, res) => {
    try {
        const {
            name,
            email,
            phone,
            countryCode,
            company,
            designation,
            industry,
            notes,
            address,
            city,
            province,
            zip,
            country,
            whatsappName,
            sourceUrl,
            verificationDate,
        } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Contact name is required",
            });
        }

        const contact = await prisma.contact.create({
            data: {
                name,
                email,
                phone,
                countryCode,
                company,
                designation,
                industry,
                notes,
                address,
                city,
                province,
                zip,
                country,
                whatsappName,
                sourceUrl,
                verificationDate: verificationDate
                    ? new Date(verificationDate)
                    : null,
                userId: "cmvqkytl40000igv2k0zjeh36",
            },
        });

        res.status(201).json({
            success: true,
            message: "Contact created successfully",
            contact,
        });

    } catch (error) {
        console.error("Error creating contact:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create contact",
        });
    }
});



// DELETE a contact
router.delete("/contacts/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const contact = await prisma.contact.delete({
            where: { id },
        });

        res.status(200).json({
            success: true,
            message: "Contact deleted successfully",
            contact,
        });

    } catch (error) {
        console.error("Error deleting contact:", error);

        res.status(500).json({
            success: false,
            message: "Failed to delete contact",
        });
    }
});



// UPDATE a contact
router.put("/contacts/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const {
            name,
            email,
            phone,
            countryCode,
            company,
            designation,
            industry,
            notes,
            address,
            city,
            province,
            zip,
            country,
            whatsappName,
            sourceUrl,
            verificationDate,
        } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Contact name is required",
            });
        }

        const contact = await prisma.contact.update({
            where: { id },
            data: {
                name,
                email,
                phone,
                countryCode,
                company,
                designation,
                industry,
                notes,
                address,
                city,
                province,
                zip,
                country,
                whatsappName,
                sourceUrl,
                verificationDate: verificationDate
                    ? new Date(verificationDate)
                    : null,
            },
        });

        res.status(200).json({
            success: true,
            message: "Contact updated successfully",
            contact,
        });

    } catch (error) {
        console.error("Error updating contact:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update contact",
        });
    }
});

export default router;
