const prisma = require('../config/db');

exports.getPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const { search, published, authorId } = req.query;
    const where = {};

    if (search) where.title = { contains: search };
    if (published !== undefined) where.published = published === 'true';
    if (authorId) where.authorId = parseInt(authorId);

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        skip,
        take: limit,
        include: { author: { select: { id: true, email: true, name: true, role: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.post.count({ where }),
    ]);

    const formatted = posts.map(p => ({ ...p, tags: JSON.parse(p.tags) }));
    res.json({ data: formatted, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getPostById = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const post = await prisma.post.findUnique({
      where: { id },
      include: { author: { select: { id: true, email: true, name: true, role: true } } },
    });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json({ ...post, tags: JSON.parse(post.tags) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createPost = async (req, res) => {
  try {
    const { title, content, published, tags } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: 'title and content are required' });
    }

    const post = await prisma.post.create({
      data: {
        title,
        content,
        published: Boolean(published),
        authorId: req.user.id,
        tags: JSON.stringify(Array.isArray(tags) ? tags : []),
      },
      include: { author: { select: { id: true, email: true, name: true, role: true } } },
    });
    res.status(201).json({ ...post, tags: JSON.parse(post.tags) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updatePost = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Post not found' });

    const canEdit =
      existing.authorId === req.user.id ||
      req.user.role === 'ADMIN' ||
      req.user.role === 'MODERATOR';
    if (!canEdit) return res.status(403).json({ error: 'Forbidden' });

    const { title, content, published, tags } = req.body;
    const data = {};
    if (title !== undefined) data.title = title;
    if (content !== undefined) data.content = content;
    if (published !== undefined) data.published = Boolean(published);
    if (tags !== undefined) data.tags = JSON.stringify(tags);

    const post = await prisma.post.update({
      where: { id },
      data,
      include: { author: { select: { id: true, email: true, name: true, role: true } } },
    });
    res.json({ ...post, tags: JSON.parse(post.tags) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Post not found' });

    const canDelete =
      existing.authorId === req.user.id ||
      req.user.role === 'ADMIN' ||
      req.user.role === 'MODERATOR';
    if (!canDelete) return res.status(403).json({ error: 'Forbidden' });

    await prisma.post.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};