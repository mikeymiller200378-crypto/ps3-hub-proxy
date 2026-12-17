
const ALLOWED_HOSTS = [
  "example.com",
  "wikipedia.org",
  "google.com",
  "youtube.com",
  "reddit.com",
  "discord.com"
];

function allowed(url) {
  return (
    url.protocol === "https:" &&
    ALLOWED_HOSTS.some(
      host => url.hostname === host ||
              url.hostname.endsWith("." + host)
    )
  );
}

function page(message) {
  return new Response(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>PS3 HUB</title>
</head>
<body>
<h2>PS3 HUB Proxy</h2>
<p>${message}</p>
<form>
<input name="url" size="35" placeholder="https://example.com">
<input type="submit" value="Open">
</form>
</body>
</html>`, {
  headers: { "Content-Type": "text/html; charset=UTF-8" }
});
}

export default {
  async fetch(request) {
    const current = new URL(request.url);
    const target = current.searchParams.get("url");

    if (!target) {
      return page("Enter a website address.");
    }

    let destination;

    try {
      destination = new URL(target);
    } catch {
      return page("Invalid website address.");
    }

    if (!allowed(destination)) {
      return page("This website is not enabled yet.");
    }

    try {
      const response = await fetch(destination.href, {
        redirect: "manual",
        headers: {
          "User-Agent": "Mozilla/5.0"
        }
      });

      if (response.status >= 300 && response.status < 400) {
        return page("This website redirected. Redirect support is not available yet.");
      }

      const type = response.headers.get("content-type") || "";

      if (!type.includes("text/html")) {
        return page("This page is not an HTML page.");
      }

      return new HTMLRewriter()
        .on("script", { element(e) { e.remove(); } })
        .on("style", { element(e) { e.remove(); } })
        .on("link", { element(e) { e.remove(); } })
        .on("form", { element(e) { e.remove(); } })
        .on("a", {
          element(e) {
            const href = e.getAttribute("href");
            if (!href) return;

            try {
              const link = new URL(href, destination);
              if (allowed(link)) {
                e.setAttribute(
                  "href",
                  current.origin + "/?url=" +
                  encodeURIComponent(link.href)
                );
              } else {
                e.removeAttribute("href");
              }
            } catch {
              e.removeAttribute("href");
            }
          }
        })
        .transform(response);
    } catch {
      return page("Could not load this website.");
    }
  }
};
