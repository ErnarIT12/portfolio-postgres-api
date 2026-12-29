// Profile controller: reads the request, calls the model and sends the response.
// In Express 5 an error inside an async function goes to the error middleware by itself,
// so try/catch is not needed here.
const Profile = require('../models/profileModel');
const HttpError = require('../utils/HttpError');

// Takes only the allowed fields from the body, so the client cannot set id or created_at
function getProfileData(body) {
    return {
        name: body.name.trim(),
        email: body.email.trim().toLowerCase(),
        professional_title: body.professional_title.trim(),
        // bio is optional: if it is missing or blank, NULL is saved
        bio: body.bio?.trim() || null
    };
}

function profileNotFound(id) {
    return new HttpError(404, `Profile with id ${id} not found`);
}

// GET /api/profiles and GET /api/profiles?title=developer
async function getAllProfiles(req, res) {
    const title = req.query.title?.trim();
    const profiles = title ? await Profile.findByTitle(title) : await Profile.findAll();
    res.json(profiles);
}

// GET /api/profiles/:id
async function getProfileById(req, res) {
    const id = Number(req.params.id);
    const profile = await Profile.findById(id);

    if (!profile) {
        throw profileNotFound(id);
    }
    res.json(profile);
}

// POST /api/profiles
async function createProfile(req, res) {
    const profile = await Profile.create(getProfileData(req.body));
    res.status(201).json(profile);
}

// PUT /api/profiles/:id
async function updateProfile(req, res) {
    const id = Number(req.params.id);
    const profile = await Profile.update(id, getProfileData(req.body));

    if (!profile) {
        throw profileNotFound(id);
    }
    res.json(profile);
}

// DELETE /api/profiles/:id
async function deleteProfile(req, res) {
    const id = Number(req.params.id);
    const deleted = await Profile.remove(id);

    if (!deleted) {
        throw profileNotFound(id);
    }
    // 204 No Content: success without a body
    res.status(204).end();
}

module.exports = {
    getAllProfiles,
    getProfileById,
    createProfile,
    updateProfile,
    deleteProfile
};
