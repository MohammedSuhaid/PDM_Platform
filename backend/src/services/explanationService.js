import Explanation from '../models/Explanation.js';

export const createExplanation = async (userId, data) => {
  const explanation = await Explanation.create({
    ...data,
    author: userId,
    version: 1,
    versionHistory: [{
      version: 1,
      title: data.title,
      content: data.content,
      editedAt: new Date()
    }]
  });
  return await explanation.populate('author', 'name avatar reputation');
};

export const getExplanations = async (queryParams = {}, userId = null) => {
  const { search, tag, sort = 'recent', page = 1, limit = 10 } = queryParams || {};
  const query = { isApproved: true };

  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { content: { $regex: search, $options: 'i' } }
    ];
  }

  if (tag) {
    query.tags = { $in: [new RegExp(tag, 'i')] };
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'rating') sortOption = { averageRating: -1 };
  if (sort === 'views') sortOption = { views: -1 };

  const total = await Explanation.countDocuments(query);
  const rawExplanations = await Explanation.find(query)
    .populate('author', 'name avatar reputation')
    .sort(sortOption)
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  let finalExplanations = rawExplanations;
  if (userId && rawExplanations.length > 0) {
    const Rating = (await import('../models/Rating.js')).default;
    const explanationIds = rawExplanations.map(e => e._id);
    const userRatings = await Rating.find({ explanation: { $in: explanationIds }, user: userId }).lean();
    const ratingMap = new Map(userRatings.map(r => [r.explanation.toString(), r]));

    finalExplanations = rawExplanations.map(exp => {
      const userRating = ratingMap.get(exp._id.toString());
      return {
        ...exp,
        isReviewed: Boolean(userRating),
        userReview: userRating ? {
          overallScore: userRating.overallScore,
          rubricScores: userRating.rubricScores,
          feedback: userRating.feedback
        } : null
      };
    });
  }

  return {
    explanations: finalExplanations,
    pagination: {
      total,
      page: Number(page),
      pages: Math.ceil(total / limit)
    }
  };
};

export const getExplanationById = async (id) => {
  const explanation = await Explanation.findByIdAndUpdate(
    id,
    { $inc: { views: 1 } },
    { new: true }
  ).populate('author coAuthors', 'name avatar reputation');

  if (!explanation) {
    const error = new Error('Explanation not found');
    error.statusCode = 404;
    throw error;
  }
  return explanation;
};

export const updateExplanation = async (id, userId, updates) => {
  const explanation = await Explanation.findById(id);
  if (!explanation) {
    const error = new Error('Explanation not found');
    error.statusCode = 404;
    throw error;
  }

  if (explanation.author.toString() !== userId.toString()) {
    const error = new Error('Not authorized to edit this explanation');
    error.statusCode = 403;
    throw error;
  }

  const nextVersion = explanation.version + 1;
  explanation.versionHistory.push({
    version: nextVersion,
    title: updates.title || explanation.title,
    content: updates.content || explanation.content,
    editedAt: new Date()
  });

  explanation.version = nextVersion;
  if (updates.title) explanation.title = updates.title;
  if (updates.content) explanation.content = updates.content;
  if (updates.tags) explanation.tags = updates.tags;
  if (updates.videoUrl !== undefined) explanation.videoUrl = updates.videoUrl;
  if (updates.interactiveSteps) explanation.interactiveSteps = updates.interactiveSteps;
  explanation.updatedAt = new Date();

  await explanation.save();
  return await explanation.populate('author', 'name avatar reputation');
};

export const deleteExplanation = async (id, userId, role) => {
  const explanation = await Explanation.findById(id);
  if (!explanation) {
    const error = new Error('Explanation not found');
    error.statusCode = 404;
    throw error;
  }

  if (explanation.author.toString() !== userId.toString() && role !== 'admin') {
    const error = new Error('Not authorized to delete this explanation');
    error.statusCode = 403;
    throw error;
  }

  await Explanation.findByIdAndDelete(id);
  return { message: 'Explanation removed successfully' };
};

export const summarizeExplanation = async (id) => {
  const explanation = await Explanation.findById(id).populate('author', 'name');
  if (!explanation) {
    const error = new Error('Explanation not found');
    error.statusCode = 404;
    throw error;
  }

  // AI Key Takeaways Engine
  const words = (explanation.content || '').split(/\s+/).filter(Boolean);
  const readingTimeMinutes = Math.max(1, Math.ceil(words.length / 180));

  const bullets = [
    `Core Focus: Master the fundamental architecture and mechanics of ${explanation.title}.`,
    `Key Insight: Efficient patterns and best practices highlighted across ${explanation.tags?.join(', ') || 'software engineering'}.`,
    `Practical Application: Real-world problem solving and optimization demonstrated with actionable code/video materials.`
  ];

  return {
    explanationId: explanation._id,
    title: explanation.title,
    author: explanation.author?.name,
    estimatedReadingTimeMinutes: readingTimeMinutes,
    keyTakeaways: bullets,
    summary: `${explanation.title} delivers deep conceptual clarity on ${explanation.tags?.slice(0, 3).join(', ') || 'the topic'}, focusing on high-impact takeaways and practical peer-reviewed insights.`
  };
};

export const generatePracticeQuiz = async (id) => {
  const explanation = await Explanation.findById(id);
  if (!explanation) {
    const error = new Error('Explanation not found');
    error.statusCode = 404;
    throw error;
  }

  const topicName = explanation.title || 'Technical Concept';

  return {
    explanationId: explanation._id,
    title: `Practice Quiz: ${explanation.title}`,
    questions: [
      {
        questionId: 1,
        question: `What is the primary objective or principle discussed in "${topicName}"?`,
        options: [
          `To optimize runtime performance and maintain clean modular structure`,
          `To increase overall memory consumption arbitrarily`,
          `To bypass architectural safeguards and type safety`,
          `To deprecate backward compatibility without warning`
        ],
        correctIndex: 0,
        explanation: 'The core focus is optimizing performance and sustaining clear, maintainable architecture.'
      },
      {
        questionId: 2,
        question: `When implementing patterns from "${topicName}", which practice is most recommended?`,
        options: [
          `Ignoring edge cases and concurrency issues`,
          `Validating inputs, isolating state mutations, and adhering to single responsibility`,
          `Hardcoding secrets in production build scripts`,
          `Removing automated test suites before deployment`
        ],
        correctIndex: 1,
        explanation: 'Input validation, immutable state isolation, and single responsibility are essential.'
      },
      {
        questionId: 3,
        question: `How does mastering "${topicName}" contribute to peer-learning on NexusEdu?`,
        options: [
          `It decreases peer Elo reputation`,
          `It fosters collaborative knowledge-sharing and reinforces verified learning`,
          `It prevents scheduled mentorship sessions`,
          `It locks token balances permanently`
        ],
        correctIndex: 1,
        explanation: 'Teaching and mastering topics enhances collaborative peer learning and boosts Elo scores.'
      }
    ]
  };
};

