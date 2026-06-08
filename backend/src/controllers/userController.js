export async function getProfile(req, res) {
  res.json({ user: req.user.publicProfile() });
}

export async function updateProfile(req, res, next) {
  try {
    const allowed = ["name", "phone", "address", "notificationSettings"];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        req.user[field] = req.body[field];
      }
    });

    await req.user.save();
    res.json({ user: req.user.publicProfile() });
  } catch (error) {
    next(error);
  }
}
