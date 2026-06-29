using SmartTransportDispatch.Domain.Entities;

namespace SmartTransportDispatch.Application.Common.Interfaces;

public record AccessTokenResult(string Token, DateTime ExpiresAt);

public interface IJwtTokenService
{
    AccessTokenResult GenerateAccessToken(User user);
    string GenerateRefreshToken();
}
