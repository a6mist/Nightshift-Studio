import asyncio


class SimulatedPublisher:
    async def publish(self, job: dict, platform: str) -> str:
        await asyncio.sleep(0)
        return f"https://example.invalid/{platform.lower()}/{job['id']}"


class PlatformNotReady(Exception):
    pass


class YouTubePublisher:
    """TODO: OAuth2 + YouTube Data API resumable upload. Upload as private first, add the
    altered/synthetic content disclosure, and expect uploads to stay private until the API
    project passes Google's audit. Store tokens outside the repo."""

    async def publish(self, job, platform):
        raise PlatformNotReady("YouTube publishing is not built yet.")


class FacebookPublisher:
    async def publish(self, job, platform):
        raise PlatformNotReady("Facebook needs Meta app review before Page posting works.")


class TikTokPublisher:
    async def publish(self, job, platform):
        raise PlatformNotReady("TikTok needs an audited app before direct posting works.")


class RoutingPublisher:
    def __init__(self, routes):
        self.routes = routes

    async def publish(self, job, platform):
        return await self.routes[platform].publish(job, platform)


def get_publisher(name: str):
    if name == "simulated":
        return SimulatedPublisher()
    if name == "youtube":  # YouTube real (when built), others still simulated
        return RoutingPublisher({"YouTube": YouTubePublisher(), "Facebook": SimulatedPublisher(),
                                 "TikTok": SimulatedPublisher()})
    raise ValueError(f"Unknown PUBLISHER: {name}")
