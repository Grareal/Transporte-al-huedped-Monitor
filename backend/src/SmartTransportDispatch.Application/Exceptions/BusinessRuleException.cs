namespace SmartTransportDispatch.Application.Exceptions;

/// <summary>
/// Se lanza cuando una operación viola una regla de negocio (p.ej. transición de estado inválida).
/// </summary>
public class BusinessRuleException : Exception
{
    public BusinessRuleException(string message) : base(message)
    {
    }
}
