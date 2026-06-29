namespace SmartTransportDispatch.Application.Exceptions;

public class AuthenticationException : Exception
{
    public AuthenticationException(string message) : base(message)
    {
    }
}

public class ForbiddenAccessException : Exception
{
    public ForbiddenAccessException(string message = "No tiene permisos para realizar esta acción.") : base(message)
    {
    }
}
