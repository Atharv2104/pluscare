const Review = require('../models/Review');
const User = require('../models/User');

// @desc    Create a review for a doctor
// @route   POST /api/reviews
// @access  Private
exports.createReview = async (req, res, next) => {
  try {
    const { doctorId, rating, comment } = req.body;
    const patientId = req.user.id;

    // Validation
    if (!rating || !comment) {
      res.status(400);
      throw new Error('Please provide a rating and a comment');
    }

    // Check if the doctor exists and is actually a doctor
    const doctor = await User.findById(doctorId);
    if (!doctor || !doctor.isDoctor) {
      res.status(404);
      throw new Error('Doctor not found');
    }

    // Check for existing review by this patient for this doctor
    const existingReview = await Review.findOne({ patientId, doctorId });
    if (existingReview) {
      res.status(400);
      throw new Error('You have already reviewed this doctor');
    }

    const review = await Review.create({
      patientId,
      doctorId,
      rating: Number(rating),
      comment
    });

    // Update doctor's average rating and reviews count
    const reviews = await Review.find({ doctorId });
    const numReviews = reviews.length;
    const avgRating = reviews.reduce((acc, item) => item.rating + acc, 0) / numReviews;

    doctor.rating = avgRating.toFixed(1);
    doctor.reviewsCount = numReviews;
    await doctor.save();

    res.status(201).json({ message: 'Review added successfully', review });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all reviews for a specific doctor
// @route   GET /api/reviews/:doctorId
// @access  Public
exports.getDoctorReviews = async (req, res, next) => {
  try {
    const { doctorId } = req.params;

    const reviews = await Review.find({ doctorId })
      .populate('patientId', 'name profilePic')
      .sort({ createdAt: -1 }); // Newest first

    res.status(200).json(reviews);
  } catch (error) {
    next(error);
  }
};
