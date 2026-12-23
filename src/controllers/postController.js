const prisma = require('../config/db');

// GET /api/posts
exports.getPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const { search, published, authorId } = req.query;
    const where = {};

    if (search) {
      where.title = { contains: search }; // SQLite не поддерживает mode: 'insensitive'
    }
    if (published !== undefined) {
      where.published = published === 'true';
    }
    if (authorId) {
      where.authorId = parseInt(authorId);
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        skip,
        take: limit,
        include: { author: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.post.count({ where }),
    ]);

    // Преобразуем JSON-строку tags обратно в массив для ответа
    const formattedPosts = posts.map(post => ({
      ...post,
      tags: JSON.parse(post.tags),
    }));

    res.json({
      data: formattedPosts,
      meta: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/posts/:id
exports.getPostById = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const post = await prisma.post.findUnique({
      where: { id },
      include: { author: true },
    });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json({ ...post, tags: JSON.parse(post.tags) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST /api/posts
exports.createPost = async (req, res) => {
  try {
    const { title, content, published, authorId, tags } = req.body;
    if (!title || !content || !authorId) {
      return res.status(400).json({ error: 'title, content, and authorId are required' });
    }

    const author = await prisma.user.findUnique({ where: { id: parseInt(authorId) } });
    if (!author) return res.status(400).json({ error: 'Author not found' });

    const post = await prisma.post.create({
      data: {
        title,
        content,
        published: Boolean(published),
        authorId: parseInt(authorId),
        tags: JSON.stringify(Array.isArray(tags) ? tags : []),
      },
      include: { author: true },
    });

    res.status(201).json({ ...post, tags: JSON.parse(post.tags) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// PATCH /api/posts/:id
exports.updatePost = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { title, content, published, tags, authorId } = req.body;

    const data = {};
    if (title !== undefined) data.title = title;
    if (content !== undefined) data.content = content;
    if (published !== undefined) data.published = Boolean(published);
    if (tags !== undefined) data.tags = JSON.stringify(tags);
    if (authorId !== undefined) data.authorId = parseInt(authorId);

    const post = await prisma.post.update({
      where: { id },
      data,
      include: { author: true },
    });

    res.json({ ...post, tags: JSON.parse(post.tags) });
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Post not found' });
    res.status(500).json({ error: error.message });
  }
};

// DELETE /api/posts/:id
exports.deletePost = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.post.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Post not found' });
    res.status(500).json({ error: error.message });
  }
};