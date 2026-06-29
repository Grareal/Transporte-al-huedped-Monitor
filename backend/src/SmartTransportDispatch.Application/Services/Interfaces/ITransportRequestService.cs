using SmartTransportDispatch.Application.Common.Models;
using SmartTransportDispatch.Application.DTOs.Requests;

namespace SmartTransportDispatch.Application.Services.Interfaces;

public interface ITransportRequestService
{
    Task<TransportRequestDto> CreateAsync(int requesterUserId, CreateTransportRequestDto dto, CancellationToken cancellationToken = default);
    Task<TransportRequestDto> GetByIdAsync(long requestId, CancellationToken cancellationToken = default);
    Task<PagedResult<TransportRequestDto>> ListAsync(RequestFilterDto filter, CancellationToken cancellationToken = default);
    Task<List<TransportRequestDto>> GetActiveAsync(CancellationToken cancellationToken = default);
    Task<List<TransportRequestDto>> GetForRequesterAsync(int requesterUserId, bool onlyActive, CancellationToken cancellationToken = default);
    Task<List<TransportRequestDto>> GetForDriverAsync(int driverId, bool onlyActive, CancellationToken cancellationToken = default);

    Task<TransportRequestDto> AssignDriverAsync(long requestId, int driverId, int operatorUserId, CancellationToken cancellationToken = default);
    Task<TransportRequestDto> ReassignDriverAsync(long requestId, int driverId, int operatorUserId, CancellationToken cancellationToken = default);
    Task<TransportRequestDto> UpdateStatusAsync(long requestId, int actingUserId, UpdateRequestStatusDto dto, CancellationToken cancellationToken = default);
    Task<TransportRequestDto> CancelAsync(long requestId, int actingUserId, CancelRequestDto dto, CancellationToken cancellationToken = default);

    Task<List<RequestStatusHistoryDto>> GetHistoryAsync(long requestId, CancellationToken cancellationToken = default);
}
