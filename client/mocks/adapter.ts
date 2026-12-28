import {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";

import { Event } from "@/core/Event";
import { Post, POSTS_PAGE_SIZE } from "@/core/Post";
import {
  comments,
  events,
  me,
  photo,
  posts,
  theme,
  toAuthor,
  universities,
  users,
} from "@/mocks/data";

// Answers the API's endpoints with the sample data, following the same rules.

interface MockRequest {
  query: Record<string, string | undefined>;
  body: any;
}

type MockReply = [status: number, data?: unknown];

const settings = {
  language: "es",
  background: "",
  primaryColor: "",
  secondaryColor: "",
  notificationsEnabled: true,
};

let lastId = 0;
const newId = () => `mock-new-${++lastId}`;

const nowInSeconds = () => Math.floor(Date.now() / 1000);

const isVisible = (post: Post) => {
  if (post.privacy === "public" || post.user.id === me.id) return true;
  const author = users.find((user) => user.id === post.user.id);
  return (
    post.privacy === "friends" && !!author?.followedByMe && author.followsMe
  );
};

const findPost = (id?: string) =>
  posts.find((post) => post.id === id && isVisible(post));

const visiblePostsOf = (userId?: string) =>
  posts.filter((post) => post.user.id === userId && isVisible(post));

const page = (list: Post[], before?: string): MockReply => {
  const start = before
    ? list.findIndex((post) => post.cursor === before) + 1
    : 0;
  return [200, list.slice(start, start + POSTS_PAGE_SIZE)];
};

// React Native's FormData has getParts() and the web one has get().
const readForm = (form: any, name: string) => {
  if (!form.getParts) return { text: form.get(name), uri: undefined };
  const part = form.getParts().find((p: any) => p.fieldName === name);
  return { text: part?.string, uri: part?.uri };
};

const setLike = (postId: string, liked: boolean): MockReply => {
  const post = findPost(postId);
  if (!post) return [404];
  if (post.likedByMe !== liked) {
    post.likedByMe = liked;
    post.likesCount += liked ? 1 : -1;
  }
  return [200];
};

const setFollow = (userId: string, followed: boolean): MockReply => {
  const user = users.find(({ id }) => id === userId);
  if (!user) return [404];
  if (user.followedByMe !== followed) {
    user.followedByMe = followed;
    user.followers += followed ? 1 : -1;
  }
  return [200];
};

// Only the own relations are known: for anyone else, a sample of people.
const connections = (
  userId: string | undefined,
  relation: "followsMe" | "followedByMe",
) =>
  users.filter((user) =>
    userId === me.id ? user[relation] : user.id !== userId,
  );

// Same rules as the API: every word has to appear, ignoring accents.
const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const matches = (search: string | undefined, ...texts: string[]) => {
  const text = plain(texts.join(" "));
  return plain(search ?? "")
    .split(/\s+/)
    .every((word) => text.includes(word));
};

const setAttendance = (eventId: string, attending: boolean): MockReply => {
  const event = events.find(({ id }) => id === eventId);
  if (!event) return [404];
  if (event.attending !== attending) {
    event.attending = attending;
    event.attendees += attending ? 1 : -1;
  }
  return [200];
};

const routes: Record<string, (request: MockRequest) => MockReply> = {
  // Any email and password work.
  "POST /auth/login": () => [200, { token: "mock-token", user: me, theme }],
  "POST /auth/register": ({ body }) => [body.email === me.email ? 409 : 201],
  "POST /auth/resend-activation": () => [200],
  "GET /universities/all": () => [200, universities],
  "GET /settings/": () => [200, settings],
  "PATCH /settings/update": ({ body }) => {
    Object.assign(settings, body);
    return [200];
  },

  "GET /posts/latest": ({ query }) =>
    page(posts.filter(isVisible), query.before),
  "GET /posts/user": ({ query }) =>
    page(visiblePostsOf(query.id), query.before),
  "POST /posts/create": ({ body }) => {
    const id = newId();
    const image = readForm(body, "image").uri;
    comments[id] = [];
    posts.unshift({
      id,
      user: toAuthor(me),
      content: readForm(body, "content").text,
      privacy: readForm(body, "privacy").text,
      imageUrl: image ? [image] : [],
      createdAt: nowInSeconds(),
      likesCount: 0,
      likedByMe: false,
      comments: 0,
      cursor: id,
    });
    return [201, { id }];
  },
  "PUT /posts/update": ({ body }) => {
    const { post_id, ...changes } = body;
    const post = findPost(post_id);
    if (!post) return [404];
    if (post.user.id !== me.id) return [403];
    Object.assign(post, changes);
    return [200];
  },
  "DELETE /posts/delete": ({ body }) => {
    const post = findPost(body.post_id);
    if (!post) return [404];
    if (post.user.id !== me.id) return [403];
    posts.splice(posts.indexOf(post), 1);
    return [200];
  },
  "POST /posts/like": ({ body }) => setLike(body.post_id, true),
  "DELETE /posts/dislike": ({ body }) => setLike(body.post_id, false),

  "GET /comments/": ({ query }) => {
    const post = findPost(query.postId);
    return post ? [200, comments[post.id]] : [404];
  },
  "POST /comments/create": ({ body }) => {
    const post = findPost(body.postId);
    if (!post) return [404];
    const id = newId();
    comments[post.id].push({
      id,
      user: toAuthor(me),
      content: body.content,
      createdAt: nowInSeconds(),
    });
    post.comments += 1;
    return [201, { id }];
  },

  "GET /user/stats": () => [
    200,
    {
      posts: visiblePostsOf(me.id).length,
      followers: users.filter((user) => user.followsMe).length,
      following: users.filter((user) => user.followedByMe).length,
    },
  ],
  "GET /user/profile": ({ query }) => {
    const user = users.find(({ id }) => id === query.id);
    if (!user) return [404];
    return [
      200,
      {
        ...user,
        posts: visiblePostsOf(user.id).length,
        isFriend: user.followedByMe && user.followsMe,
      },
    ];
  },
  "GET /user/search": ({ query }) => [
    200,
    users.filter((user) =>
      matches(
        query.q,
        user.fullName,
        user.username,
        user.career,
        user.university,
      ),
    ),
  ],
  "GET /user/suggested": () => [
    200,
    users
      .filter((user) => !user.followedByMe)
      .sort((a, b) => Number(b.followsMe) - Number(a.followsMe)),
  ],
  "GET /user/followers": ({ query }) => [200, connections(query.id, "followsMe")],
  "GET /user/following": ({ query }) => [
    200,
    connections(query.id, "followedByMe"),
  ],
  "POST /user/avatar": ({ body }) => {
    me.avatar = readForm(body, "avatar").uri ?? photo("uw-avatar-new", "96/96");
    posts
      .filter((post) => post.user.id === me.id)
      .forEach((post) => (post.user = toAuthor(me)));
    return [200, { avatar: me.avatar, user: me }];
  },
  "POST /user/follow": ({ body }) => setFollow(body.user_id, true),
  "DELETE /user/unfollow": ({ body }) => setFollow(body.user_id, false),
  "GET /events/upcoming": ({ query }) => [
    200,
    events.filter((event) =>
      matches(query.q, event.title, event.description, event.location),
    ),
  ],
  "GET /events/mine": () => [
    200,
    events.filter(
      (event) => event.attending || event.organizer.id === me.id,
    ),
  ],
  "POST /events/create": ({ body }) => {
    const startsAt = Date.parse(readForm(body, "startsAt").text) / 1000;
    if (!(startsAt > nowInSeconds())) return [400];
    const event: Event = {
      id: newId(),
      title: readForm(body, "title").text,
      description: readForm(body, "description").text,
      location: readForm(body, "location").text,
      imageUrl: readForm(body, "image").uri ?? "",
      startsAt,
      organizer: toAuthor(me),
      attendees: 1,
      attending: true,
    };
    events.push(event);
    events.sort((a, b) => a.startsAt - b.startsAt);
    return [201, { id: event.id }];
  },
  "POST /events/attend": ({ body }) => setAttendance(body.event_id, true),
  "DELETE /events/leave": ({ body }) => setAttendance(body.event_id, false),
  "DELETE /events/delete": ({ body }) => {
    const index = events.findIndex(({ id }) => id === body.event_id);
    if (index < 0) return [404];
    if (events[index].organizer.id !== me.id) return [403];
    events.splice(index, 1);
    return [200];
  },

  "PATCH /user/update": ({ body }) => {
    const { email, password, oldPassword, ...changes } = body;
    if (password && !oldPassword) return [400];
    Object.assign(me, changes);
    return [
      200,
      {
        user: me,
        pendingEmail: email,
        theme: changes.university ? theme : undefined,
      },
    ];
  },
};

export async function mockAdapter(
  config: InternalAxiosRequestConfig,
): Promise<AxiosResponse> {
  // Long enough to see the loading states.
  await new Promise((resolve) => setTimeout(resolve, 400));

  const [path, search] = (config.url ?? "").split("?");
  const route = routes[`${config.method?.toUpperCase()} ${path}`];
  const query = {
    ...Object.fromEntries(new URLSearchParams(search)),
    ...config.params,
  };
  // Axios already serialized the JSON bodies; forms arrive as they are.
  const body =
    typeof config.data === "string" ? JSON.parse(config.data) : config.data;
  const [status, data = null] = route ? route({ query, body }) : [404];

  const response: AxiosResponse = {
    // Copied so the screens never share objects with the sample data.
    data: JSON.parse(JSON.stringify(data)),
    status,
    statusText: "",
    headers: {},
    config,
  };
  if (status >= 400) {
    throw new AxiosError(`Mock ${status}`, undefined, config, null, response);
  }
  return response;
}
