const express = require('express');
const profileController = require('../controllers/profileController');
const { validateId, validateTitleFilter, validateProfile } = require('../middleware/validate');

const router = express.Router();

// All paths here start with /api/profiles (see app.js)
router.get('/', validateTitleFilter, profileController.getAllProfiles);
router.get('/:id', validateId, profileController.getProfileById);
router.post('/', validateProfile, profileController.createProfile);
router.put('/:id', validateId, validateProfile, profileController.updateProfile);
router.delete('/:id', validateId, profileController.deleteProfile);

module.exports = router;
